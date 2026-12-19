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
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'

import { coverDraft } from '@/features/pricing/lib/cover-draft'
import { saveCanvasDraft } from '@/features/studio/canvas-draft'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'

import { Canvas } from '../index'
import { loadLocalDraft, saveLocalDraft } from '../project'

let client: QueryClient

afterEach(() => {
  cleanup()
  client.clear()
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  localStorage.clear()
  sessionStorage.clear()
})

async function openCanvas() {
  const user = userEvent.setup()
  useAuthStore.getState().auth.setUser({ id: 8, username: 'creator', role: 1 })
  const responses: Record<string, unknown> = {
    '/api/user/self': { id: 8, group: 'default' },
    '/api/user/self/groups': { default: { ratio: 1 } },
    '/api/user/models': ['gpt-image-2'],
    '/api/subscription/self': { subscriptions: [] },
  }
  vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (!(url in responses)) throw new Error(`Unexpected request ${url}`)
    return { data: { success: true, data: responses[url] } }
  })
  const post = vi
    .spyOn(api, 'post')
    .mockRejectedValue(new Error('Unexpected request'))
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createRouter({
    routeTree: createRootRoute({ component: Canvas }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  await router.load()
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  await screen.findByRole('combobox', { name: 'Aspect ratio' })
  return { user, post }
}

const button = (name: string) => screen.getByRole('button', { name })
const prompt = () => screen.getByRole('textbox', { name: 'Creative prompt' })

test('trying a model fills the prompt editor without overwriting a local draft or requesting a quote', async () => {
  saveLocalDraft(8, { kind: 'image', prompt: 'Saved work' })
  saveCanvasDraft(coverDraft('gpt-image-2', 'image', 'en', 'trial'))
  const { post } = await openCanvas()
  expect((prompt() as HTMLTextAreaElement).value).toMatch(/astronaut/i)
  expect(prompt()).toBeEnabled()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(loadLocalDraft(8)).toMatchObject({ prompt: 'Saved work' })
  expect(post).not.toHaveBeenCalled()
})

test('a user without a plan can save and restore the current prompt and model settings without requesting a quote', async () => {
  const { user, post } = await openCanvas()
  await user.type(prompt(), 'Sunset')
  const ratio = screen.getByRole('combobox', { name: 'Aspect ratio' })
  await user.selectOptions(ratio, '9:16')
  expect(loadLocalDraft(8)).toBeNull()
  const trigger = button('Local draft')
  trigger.focus()
  await user.keyboard('{Enter}')
  const dialog = await screen.findByRole('dialog', { name: 'Local draft' })
  expect(dialog).toHaveAccessibleDescription(/one draft per account/)
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await user.click(button('Save draft'))
  await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'))
  expect(loadLocalDraft(8)).toEqual({
    prompt: 'Sunset',
    model: 'gpt-image-2',
    kind: 'image',
    ratio: '9:16',
  })

  await user.click(button('Clear'))
  expect(prompt()).toHaveValue('')
  await user.click(trigger)
  expect(await screen.findByText('Sunset')).toBeVisible()
  await user.click(button('Restore draft'))
  const confirm = within(await screen.findByRole('alertdialog'))
  await user.click(confirm.getByRole('button', { name: 'Restore draft' }))
  await waitFor(() => expect(prompt()).toHaveValue('Sunset'))
  expect(ratio).toHaveValue('9:16')
  expect(post).not.toHaveBeenCalled()
})

test('copying a prompt without a subscription does not save it or start generation', async () => {
  const { user, post } = await openCanvas()
  expect(
    screen.queryByRole('button', { name: 'Copy prompt' })
  ).not.toBeInTheDocument()
  await user.type(prompt(), 'A field of flowers')
  await user.click(button('Copy prompt'))
  expect(await navigator.clipboard.readText()).toBe('A field of flowers')
  expect(loadLocalDraft(8)).toBeNull()
  expect(post).not.toHaveBeenCalled()
})

test('replacement requires confirmation and preserves the old draft when canceled', async () => {
  saveLocalDraft(8, { kind: 'image', prompt: 'Original' })
  const { user, post } = await openCanvas()
  await user.type(prompt(), 'New version')
  await user.click(button('Local draft'))
  await user.click(button('Replace draft'))
  await user.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', {
      name: 'Cancel',
    })
  )
  await waitFor(() =>
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  )
  expect(loadLocalDraft(8)).toMatchObject({ prompt: 'Original' })
  await user.click(button('Replace draft'))
  const confirm = within(await screen.findByRole('alertdialog'))
  await user.click(confirm.getByRole('button', { name: 'Replace draft' }))
  expect(loadLocalDraft(8)).toMatchObject({ prompt: 'New version' })
  expect(post).not.toHaveBeenCalled()
})

test('a saved draft never overrides the Studio handoff and restoring a revoked model keeps generation disabled', async () => {
  saveLocalDraft(8, {
    kind: 'image',
    model: 'nano-banana-3',
    prompt: 'Old prompt',
  })
  saveCanvasDraft({
    kind: 'image',
    model: 'gpt-image-2',
    prompt: 'From Studio',
  })
  const { user, post } = await openCanvas()
  expect(prompt()).toHaveValue('From Studio')
  await user.click(button('Local draft'))
  await user.click(button('Restore draft'))
  const confirm = within(await screen.findByRole('alertdialog'))
  await user.click(confirm.getByRole('button', { name: 'Restore draft' }))
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'This model is unavailable for your account.'
  )
  expect(prompt()).toHaveValue('Old prompt')
  expect(button('Generate')).toBeDisabled()
  expect(post).not.toHaveBeenCalled()
})

test('a damaged draft can be deleted without changing the editor or triggering a request', async () => {
  saveLocalDraft(8, { kind: 'image', prompt: 'Old prompt' })
  localStorage.setItem(localStorage.key(0) ?? 'missing', 'broken')
  const { user, post } = await openCanvas()
  await user.type(prompt(), 'Keep this')
  await user.click(button('Local draft'))
  expect(await screen.findByText(/draft is damaged/)).toBeVisible()
  expect(
    screen.queryByRole('button', { name: 'Restore draft' })
  ).not.toBeInTheDocument()
  await user.click(button('Delete draft'))
  const confirm = within(await screen.findByRole('alertdialog'))
  await user.click(confirm.getByRole('button', { name: 'Delete draft' }))
  await waitFor(() => expect(prompt()).toHaveValue('Keep this'))
  expect(loadLocalDraft(8)).toBeNull()
  expect(post).not.toHaveBeenCalled()
})

test('the save action stays disabled for an empty prompt or embedded link', async () => {
  const { user, post } = await openCanvas()
  await user.click(button('Local draft'))
  expect(button('Save draft')).toBeDisabled()
  await user.keyboard('{Escape}')
  await user.type(prompt(), 'https://example.test/media')
  await user.click(button('Local draft'))
  expect(button('Save draft')).toBeDisabled()
  expect(screen.getByRole('status')).toHaveTextContent(/Remove links/)
  expect(post).not.toHaveBeenCalled()
})

test('when storage access is blocked the dialog explains why saving is unavailable', async () => {
  const { user, post } = await openCanvas()
  await user.type(prompt(), 'Keep this')
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('disabled')
  })
  await user.click(button('Local draft'))
  expect(
    await screen.findByText(/Browser storage is unavailable/)
  ).toBeVisible()
  expect(button('Save draft')).toBeDisabled()
  expect(post).not.toHaveBeenCalled()
})
