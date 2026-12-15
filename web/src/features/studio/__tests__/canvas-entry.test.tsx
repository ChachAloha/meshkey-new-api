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
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'

import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { useAuthStore } from '@/stores/auth-store'

import { consumeCanvasDraft, saveCanvasDraft } from '../canvas-draft'
import { Home } from '../index'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  useAuthStore.getState().auth.reset()
  saveCanvasDraft()
})

async function openHome(enabled = true) {
  const user = userEvent.setup()
  const client = new QueryClient()
  client.setQueryData(STATUS_QUERY_KEY, {
    SidebarModulesAdmin: JSON.stringify({ chat: { playground: enabled } }),
  })
  const root = createRootRoute()
  const home = createRoute({
    getParentRoute: () => root,
    path: '/',
    component: Home,
  })
  const canvas = createRoute({
    getParentRoute: () => root,
    path: '/playground',
    component: () => <h1>Canvas</h1>,
  })
  const router = createRouter({
    routeTree: root.addChildren([home, canvas]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  await screen.findByRole('heading', { name: 'Inspiration gallery' })
  return { user, router }
}

test('Start creating navigates directly to the canvas without applying an abandoned draft', async () => {
  const { user } = await openHome()
  saveCanvasDraft({ prompt: 'Discard this' })
  const start = screen.getByRole('button', { name: 'Start creating' })
  expect(start).toHaveAttribute('href', '/playground')
  await user.click(start)
  expect(await screen.findByRole('heading', { name: 'Canvas' })).toBeVisible()
  expect(consumeCanvasDraft()).toBeNull()
})

test('the gallery sends the edited prompt once through sign-in and keeps it out of the URL', async () => {
  const { user, router } = await openHome()
  await user.click(screen.getByRole('button', { name: /Chasing Dusk/ }))
  const modal = within(await screen.findByRole('dialog'))
  const prompt = modal.getByRole('textbox', { name: 'Example prompt' })
  await user.clear(prompt)
  expect(modal.getByRole('button', { name: 'Use in canvas' })).toBeDisabled()
  expect(
    modal.getByRole('button', { name: 'Use in API example' })
  ).toBeDisabled()
  await user.type(prompt, 'Silver trees')
  await user.click(modal.getByRole('button', { name: 'Use in canvas' }))
  await screen.findByRole('heading', { name: 'Canvas' })
  expect(router.state.location.href).toBe('/playground')
  useAuthStore.getState().auth.setUser({ id: 51, username: 'creator', role: 1 })
  expect(consumeCanvasDraft()).toEqual({
    kind: 'video',
    model: 'veo3-1-fast',
    prompt: 'Silver trees',
  })
  expect(consumeCanvasDraft()).toBeNull()
})

test('super resolution uses the public image as input rather than the gallery caption', async () => {
  const { user } = await openHome()
  await user.click(screen.getByRole('button', { name: /Winter Spirit/ }))
  const modal = within(await screen.findByRole('dialog'))
  await user.click(modal.getByRole('button', { name: 'Use in canvas' }))
  await screen.findByRole('heading', { name: 'Canvas' })
  expect(consumeCanvasDraft()).toEqual({
    kind: 'upscale',
    model: 'nano-banana-3',
    image: `${window.location.origin}/mk/v1/fox.webp`,
  })
})

test('the API example dialog remains available when the canvas module is disabled', async () => {
  const { user } = await openHome(false)
  await user.click(screen.getByRole('button', { name: 'Start creating' }))
  const modal = within(await screen.findByRole('dialog'))
  expect(modal.queryByRole('button', { name: 'Use in canvas' })).toBeNull()
  expect(
    modal.getByRole('button', { name: 'Use in API example' })
  ).toBeVisible()
})

test('a draft prepared under one account is discarded after switching accounts', () => {
  const auth = useAuthStore.getState().auth
  auth.setUser({ id: 12, username: 'alice', role: 1 })
  saveCanvasDraft({ prompt: 'private' })
  auth.setUser({ id: 13, username: 'bob', role: 1 })
  expect(consumeCanvasDraft()).toBeNull()
})

test('a draft expires instead of being applied after a long absence', () => {
  const time = Date.now()
  saveCanvasDraft({ prompt: 'old' })
  vi.spyOn(Date, 'now').mockReturnValue(time + 60 * 60 * 1000)
  expect(consumeCanvasDraft()).toBeNull()
})

test('an untrusted image cannot be forwarded from a stored draft', () => {
  saveCanvasDraft({ image: 'https://other.invalid/mk/v1/fox.webp' })
  expect(consumeCanvasDraft()).toBeNull()
})

test('a draft is usable once in the SPA if session storage is blocked', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('blocked', 'SecurityError')
  })
  saveCanvasDraft({ prompt: 'local' })
  expect(consumeCanvasDraft()).toEqual({ prompt: 'local' })
  expect(consumeCanvasDraft()).toBeNull()
})
