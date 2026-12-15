/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { expect, test, vi } from 'vitest'

import { estimate, finished, readAccount, readTasks, submit } from '../api'

const { post, getSelf, tasks } = vi.hoisted(() => ({
  post: vi.fn(),
  getSelf: vi.fn(),
  tasks: vi.fn(),
}))
vi.mock('@/lib/api', () => ({ api: { post }, getSelf }))
vi.mock('@/features/usage-logs/api', () => ({ getUserTaskLogs: tasks }))

const payload = { model: 'gpt-image-2', prompt: 'flowers' }
const quote = {
  quote_id: 'hold',
  quota: 25,
  balance: 55,
  expires_at: 12345,
  fallback: false,
}
const success = (data: unknown) => ({ data: { success: true, data } })

test('quoting alone never submits a generation', async () => {
  post.mockResolvedValueOnce(success(quote))
  await expect(estimate(payload)).resolves.toEqual(quote)
  expect(post).toHaveBeenCalledTimes(1)
  expect(post).toHaveBeenCalledWith(
    '/api/canvas/quote',
    { payload },
    expect.any(Object)
  )
})

test('submits a confirmed quote once and prevents session replay', async () => {
  post.mockResolvedValueOnce(success({ task_id: 'job_1' }))
  await expect(submit(payload, quote.quote_id)).resolves.toBe('job_1')
  expect(post).toHaveBeenCalledTimes(1)
  expect(post).toHaveBeenCalledWith(
    '/api/canvas/generate',
    { payload, quote_id: 'hold' },
    expect.objectContaining({ singleUseAuthorization: true })
  )
})

test('does not retry a charge on uncertain responses or accept untrusted task IDs', async () => {
  post
    .mockRejectedValueOnce(new Error('timeout'))
    .mockResolvedValueOnce(success({ task_id: '../task' }))
  await expect(submit(payload, 'one')).rejects.toThrow('submit_unknown')
  await expect(submit(payload, 'two')).rejects.toThrow('submit_unknown')
  expect(post).toHaveBeenCalledTimes(2)
})

test('keeps insufficient balance and quote expiration errors actionable', async () => {
  post
    .mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: { code: 'insufficient_balance' } },
    })
    .mockResolvedValueOnce({ data: { success: false, code: 'quote_expired' } })
  await expect(submit(payload, 'one')).rejects.toThrow('insufficient_balance')
  await expect(submit(payload, 'two')).rejects.toThrow('quote_expired')
})

test('separates provider quota from wallet failures before and after confirmation', async () => {
  const unavailable = {
    isAxiosError: true,
    response: { status: 409, data: { code: 'provider_quota' } },
  }
  post.mockRejectedValueOnce(unavailable).mockRejectedValueOnce(unavailable)
  await expect(estimate(payload)).rejects.toThrow('provider_quota')
  expect(post).toHaveBeenCalledTimes(1)
  await expect(submit(payload, 'previous-quote')).rejects.toThrow(
    'provider_quota'
  )
  expect(post).toHaveBeenCalledTimes(2)
})

test('loads only the signed-in account and its own requested media jobs', async () => {
  getSelf.mockResolvedValueOnce({
    success: true,
    data: { id: 9, quota: 25, group: 'default' },
  })
  await expect(readAccount(8)).rejects.toThrow('unauthorized')
  const row = { user_id: 8, platform: 'APIPod', task_id: 'one' }
  tasks.mockResolvedValueOnce({
    success: true,
    data: {
      items: [
        row,
        { ...row, user_id: 9 },
        { ...row, task_id: 'two' },
        { ...row, platform: 'other' },
      ],
    },
  })
  await expect(readTasks(8, 'one')).resolves.toEqual([row])
  expect(tasks).toHaveBeenCalledWith({ p: 1, page_size: 1, task_id: 'one' })
  expect(['SUCCESS', 'FAILURE', 'CANCELLED', 'CANCELED'].every(finished)).toBe(
    true
  )
  expect(finished('IN_PROGRESS')).toBe(false)
})
