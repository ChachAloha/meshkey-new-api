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

import {
  estimate,
  finished,
  readAccount,
  readSubscriptionQuota,
  readTasks,
  submit,
} from '../api'

const { post, get, getSelf, tasks } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  getSelf: vi.fn(),
  tasks: vi.fn(),
}))
vi.mock('@/lib/api', () => ({ api: { get, post }, getSelf }))
vi.mock('@/features/usage-logs/api', () => ({ getUserTaskLogs: tasks }))

const payload = { model: 'gpt-image-2', prompt: 'flowers' }
const quote = {
  quote_id: 'hold',
  quota: 25,
  balance: 55,
  unlimited: false,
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

test('keeps subscription and quote expiration errors actionable', async () => {
  post
    .mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: { code: 'subscription_insufficient' } },
    })
    .mockResolvedValueOnce({ data: { success: false, code: 'quote_expired' } })
  await expect(submit(payload, 'one')).rejects.toThrow(
    'subscription_insufficient'
  )
  await expect(submit(payload, 'two')).rejects.toThrow('quote_expired')
})

test('separates provider quota from subscription failures before and after confirmation', async () => {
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

test('loads only MeshKey tasks into the signed-in account history', async () => {
  const row = { user_id: 8, platform: 'meshkey', task_id: 'one' }
  tasks.mockResolvedValueOnce({
    success: true,
    data: {
      items: [row, { ...row, user_id: 9 }, { ...row, platform: 'other' }],
    },
  })
  await expect(readTasks(8)).resolves.toEqual([row])
})

test('loads only the signed-in account and its own requested media jobs', async () => {
  getSelf.mockResolvedValueOnce({
    success: true,
    data: { id: 9, quota: 25, group: 'default' },
  })
  await expect(readAccount(8)).rejects.toThrow('unauthorized')
  const row = { user_id: 8, platform: 'MeshKey', task_id: 'one' }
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

const now = Math.floor(Date.now() / 1000)
const plan = {
  id: 1,
  plan_id: 1,
  user_id: 8,
  status: 'active',
  start_time: now - 60,
  end_time: now + 3600,
  amount_total: 500,
  amount_used: 100,
  next_reset_time: 0,
}

function subscriptions(...plans: Partial<typeof plan>[]) {
  get.mockResolvedValueOnce(
    success({
      subscriptions: plans.map((fields) => ({
        subscription: { ...plan, ...fields },
      })),
    })
  )
}

test('uses only the account group and the largest remaining single subscription', async () => {
  getSelf.mockResolvedValueOnce({
    success: true,
    data: { id: 8, quota: 75000000, group: 'default' },
  })
  await expect(readAccount(8)).resolves.toEqual({ group: 'default' })
  subscriptions(
    {},
    { amount_used: 200, next_reset_time: now + 60 },
    { amount_total: 0, user_id: 9 },
    { amount_total: 0, status: 'cancelled' },
    { amount_total: 0, start_time: now + 120 },
    { amount_total: 0, end_time: now }
  )
  await expect(readSubscriptionQuota(8)).resolves.toEqual({
    active: [plan, { ...plan, amount_used: 200, next_reset_time: now + 60 }],
    remaining: 400,
    unlimited: false,
    refreshAt: now + 60,
  })
  expect(get).toHaveBeenCalledWith('/api/subscription/self')
})

test('applies due subscription resets and refreshes at the next plan boundary', async () => {
  subscriptions(
    { next_reset_time: now, amount_used: 499 },
    { end_time: now + 60 }
  )
  await expect(readSubscriptionQuota(8)).resolves.toEqual({
    active: [
      { ...plan, end_time: now + 60 },
      { ...plan, amount_used: 0 },
    ],
    remaining: 500,
    unlimited: false,
    refreshAt: now + 60,
  })
})

test('distinguishes absent, exhausted, and unlimited subscriptions', async () => {
  subscriptions()
  subscriptions({ amount_used: 501 })
  subscriptions({}, { amount_total: 0 })
  await expect(readSubscriptionQuota(8)).resolves.toMatchObject({
    remaining: null,
    unlimited: false,
  })
  await expect(readSubscriptionQuota(8)).resolves.toMatchObject({
    remaining: 0,
    unlimited: false,
  })
  await expect(readSubscriptionQuota(8)).resolves.toMatchObject({
    unlimited: true,
  })
})
