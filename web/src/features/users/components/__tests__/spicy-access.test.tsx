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
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toaster } from 'sonner'
import { afterEach, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'

import type { User } from '../../types'
import { UsersMutateDrawer } from '../users-mutate-drawer'
import { UsersProvider } from '../users-provider'

const target: User = {
  id: 42,
  username: 'creator',
  display_name: 'Creator',
  role: 1,
  status: 1,
  quota: 0,
  used_quota: 0,
  request_count: 0,
  group: 'default',
}
const privateGroup = 'apipod-18plus'
const label = 'Spicy model access (18+)'
let client: QueryClient

function openEditor(
  group: string,
  groups = ['default', 'premium', privateGroup],
  returnedUserId = target.id
) {
  useAuthStore
    .getState()
    .auth.setUser({ id: 1, username: 'operator', role: 10 })
  vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (url === '/api/authz/catalog') {
      return { data: { success: true, data: { resources: [], roles: [] } } }
    }
    if (url === '/api/group/') {
      return { data: { success: true, data: groups } }
    }
    return {
      data: { success: true, data: { ...target, id: returnedUserId, group } },
    }
  })
  const put = vi
    .spyOn(api, 'put')
    .mockResolvedValue({ data: { success: true } })
  const close = vi.fn()
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <Toaster />
      <UsersProvider>
        <UsersMutateDrawer open onOpenChange={close} currentRow={target} />
      </UsersProvider>
    </QueryClientProvider>
  )
  return { put, close, user: userEvent.setup() }
}

afterEach(() => {
  client.clear()
  useAuthStore.getState().auth.reset()
})

it('enables Spicy only after the administrator confirms eligibility and saves the user', async () => {
  const { put, close, user } = openEditor('default')
  await screen.findByDisplayValue('Creator')
  const toggle = screen.getByRole('switch', { name: label })
  expect(toggle).not.toBeChecked()
  await waitFor(() =>
    expect(toggle).not.toHaveAttribute('aria-disabled', 'true')
  )
  toggle.focus()
  await user.keyboard(' ')
  const dialog = await screen.findByRole('alertdialog')
  expect(dialog).toHaveAccessibleDescription(/creator.*18.*region/)
  await user.click(
    within(dialog).getByRole('button', { name: 'Confirm eligibility' })
  )
  expect(toggle).toBeChecked()
  expect(screen.getByRole('combobox', { name: 'Group' })).toHaveValue(
    privateGroup
  )
  expect(put).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: 'Save changes' }))
  await waitFor(() => expect(close).toHaveBeenCalledWith(false))
  expect(put).toHaveBeenCalledWith(
    '/api/user/',
    expect.objectContaining({ id: 42, group: privateGroup }),
    {}
  )
})

it('requires the same confirmation in the group picker and preserves the old group on cancel', async () => {
  const { put, user } = openEditor('default')
  await screen.findByDisplayValue('Creator')
  const picker = screen.getByRole('combobox', { name: 'Group' })
  await user.click(picker)
  await user.click(await screen.findByRole('option', { name: privateGroup }))
  const dialog = await screen.findByRole('alertdialog')
  await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
  expect(screen.getByRole('switch', { name: label })).not.toBeChecked()
  expect(picker).toHaveValue('default')
  expect(put).not.toHaveBeenCalled()
})

it('uses fresh account permissions and returns the account to default on revocation', async () => {
  const { put, close, user } = openEditor(privateGroup)
  await screen.findByDisplayValue('Creator')
  const toggle = screen.getByRole('switch', { name: label })
  expect(toggle).toBeChecked()
  await user.click(toggle)
  expect(toggle).not.toBeChecked()
  expect(screen.getByRole('combobox', { name: 'Group' })).toHaveValue('default')
  await user.click(screen.getByRole('button', { name: 'Save changes' }))
  await waitFor(() => expect(close).toHaveBeenCalledWith(false))
  expect(put).toHaveBeenCalledWith(
    '/api/user/',
    expect.objectContaining({ id: 42, group: 'default' }),
    {}
  )
})

it('keeps access and saving disabled when the loaded user does not match the requested account', async () => {
  const { put } = openEditor(privateGroup, ['default', privateGroup], 99)
  await screen.findByText('Failed to load')
  const toggle = screen.getByRole('switch', { name: label })
  expect(toggle).toHaveAttribute('aria-disabled', 'true')
  expect(toggle).not.toBeChecked()
  expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  expect(put).not.toHaveBeenCalled()
})

it('shows the server rejection and keeps the edit open when saving a revocation fails', async () => {
  const { put, close, user } = openEditor(privateGroup)
  put.mockResolvedValueOnce({
    data: { success: false, message: 'Permission denied' },
  })
  await screen.findByDisplayValue('Creator')
  await user.click(screen.getByRole('switch', { name: label }))
  await user.click(screen.getByRole('button', { name: 'Save changes' }))
  expect(await screen.findByText('Permission denied')).toBeInTheDocument()
  expect(close).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
})

it.each([
  ['premium', ['default', 'premium', privateGroup]],
  ['default', ['default']],
] as const)(
  'preserves %s when the switch is unavailable',
  async (group, groups) => {
    const { put, user, close } = openEditor(group, [...groups])
    await screen.findByDisplayValue('Creator')
    const toggle = screen.getByRole('switch', { name: label })
    expect(toggle).toHaveAttribute('aria-disabled', 'true')
    expect(toggle).toHaveAccessibleDescription()
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(close).toHaveBeenCalledWith(false))
    expect(put).toHaveBeenCalledWith(
      '/api/user/',
      expect.objectContaining({ id: 42, group }),
      {}
    )
  }
)
