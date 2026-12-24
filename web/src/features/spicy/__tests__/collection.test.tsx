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
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import {
  act,
  cleanup,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { StudioNav } from '@/components/layout/components/studio-nav'
import { invalidateModelPricing } from '@/features/model-pricing/api'
import { mediaPriceExpression } from '@/features/model-pricing/media-multiplier'
import { usePublicPricingData } from '@/features/pricing/hooks/use-pricing-data'
import { consumeCanvasDraft } from '@/features/studio/canvas-draft'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'
import { useSystemConfigStore } from '@/stores/system-config-store'

import { Spicy } from '../index'

const session = { id: 8, group: 'meshkey-18plus', ratio: 1 }
let client: QueryClient

beforeEach(() => {
  session.id = 8
  session.group = 'meshkey-18plus'
  session.ratio = 1
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})
afterEach(() => {
  cleanup()
  client.clear()
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  window.sessionStorage.clear()
  window.localStorage.clear()
  vi.restoreAllMocks()
})

async function visit(
  options: {
    guest?: boolean
    storedGroup?: string
    home?: boolean
    ids?: string[]
    hidePricing?: boolean
    pricingError?: boolean
    sharedGroup?: boolean
  } = {}
) {
  if (!options.guest) {
    useAuthStore.getState().auth.setUser({
      id: 8,
      username: 'creator',
      role: 1,
      group: options.storedGroup ?? 'meshkey-18plus',
    })
  }
  const ids = options.ids ?? [
    'seedance-2.5-spicy-t2v',
    'seedance-2.5-spicy-r2v',
    'z-image-spicy',
    'qwen-image-edit-spicy',
    'seedance-2.5-t2v',
    'unknown-spicy',
  ]
  const get = vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (url === '/api/status') {
      return {
        data: {
          success: true,
          data: { HeaderNavModules: { pricing: !options.hidePricing } },
        },
      }
    }
    if (url === '/api/user/self') {
      return { data: { success: true, data: { ...session } } }
    }
    if (url === '/api/pricing') {
      if (options.pricingError) return { data: { success: false } }
      return {
        data: {
          success: true,
          group_ratio: { other: 0.25, [session.group]: session.ratio },
          vendors: [
            { id: 1, name: 'ByteDance' },
            { id: 2, name: 'Alibaba' },
          ],
          data: [
            ...ids.map((model_name) => ({
              model_name,
              vendor_id: model_name.startsWith('seedance') ? 1 : 2,
              enable_groups: options.sharedGroup
                ? ['other', session.group]
                : [session.group],
              billing_mode: 'tiered_expr',
              billing_expr: mediaPriceExpression(model_name),
            })),
            { model_name: 'seedream-5.5-spicy', enable_groups: ['other'] },
            { model_name: 'seedream-5.5-spicy', enable_groups: session.group },
          ],
        },
      }
    }
    throw new Error('Unexpected API call')
  })
  const root = createRootRoute({
    component: () => (
      <>
        <StudioNav />
        <Outlet />
      </>
    ),
  })
  const home = createRoute({
    getParentRoute: () => root,
    path: '/',
    component: () => <h1>Home</h1>,
  })
  const spicy = createRoute({
    getParentRoute: () => root,
    path: '/spicy',
    component: Spicy,
  })
  const details = createRoute({
    getParentRoute: () => root,
    path: '/pricing/$modelId',
    component: () => <h1>Model details</h1>,
  })
  const canvas = createRoute({
    getParentRoute: () => root,
    path: '/playground',
    component: () => <h1>Canvas</h1>,
  })
  const router = createRouter({
    routeTree: root.addChildren([home, spicy, details, canvas]),
    history: createMemoryHistory({
      initialEntries: [options.home ? '/' : '/spicy'],
    }),
  })
  await router.load()
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  return { user: userEvent.setup(), get }
}

test.each([
  { guest: true, storedGroup: undefined },
  { guest: false, storedGroup: 'default' },
  { guest: false, storedGroup: 'apipod-18plus-extra' },
])(
  'hides Spicy on both menus and replaces direct visits for $storedGroup (guest=$guest)',
  async (options) => {
    session.group = 'default'
    const { user, get } = await visit(options)
    expect(await screen.findByRole('heading', { name: 'Home' })).toBeVisible()
    expect(screen.queryByText(/Spicy/i)).not.toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'Toggle navigation menu' })
    )
    const menu = within(await screen.findByRole('menu'))
    expect(menu.getByText('Model Square')).toBeVisible()
    expect(menu.queryByText('Spicy')).not.toBeInTheDocument()
    expect(get.mock.calls.map(([url]) => url)).not.toContain('/api/pricing')
    expect(get.mock.calls.map(([url]) => url)).not.toContain('/api/user/self')
  }
)

test('switching to an ordinary group immediately hides the menu and the collection', async () => {
  await visit()
  await screen.findByRole('article', { name: 'Seedance 2.5 Spicy' })
  act(() => {
    useAuthStore
      .getState()
      .auth.setUser({ id: 8, username: 'creator', role: 1, group: 'default' })
  })
  expect(screen.queryByText(/Spicy/i)).not.toBeInTheDocument()
  expect(await screen.findByRole('heading', { name: 'Home' })).toBeVisible()
})

test('a stale session grant cannot reveal the introductory page or navigation', async () => {
  session.group = 'default'
  const { get } = await visit()
  expect(await screen.findByRole('heading', { name: 'Home' })).toBeVisible()
  expect(screen.queryByText(/Spicy/i)).not.toBeInTheDocument()
  expect(get.mock.calls.map(([url]) => url)).not.toContain('/api/pricing')
})

test('verified access shows both menus without fetching the catalog on the homepage', async () => {
  const { user, get } = await visit({ home: true })
  const link = await screen.findByRole('link', { name: 'Spicy' })
  expect(link).toHaveAttribute('href', '/spicy')
  expect(get.mock.calls.map(([url]) => url)).not.toContain('/api/pricing')
  await user.click(
    screen.getByRole('button', { name: 'Toggle navigation menu' })
  )
  expect(
    within(await screen.findByRole('menu')).getByText('Spicy')
  ).toBeVisible()
  await user.keyboard('{Escape}')
  await user.click(link)
  const faq = await screen.findByRole('button', {
    name: 'Who can use Spicy models?',
  })
  faq.focus()
  await user.keyboard('{Enter}')
  expect(faq).toHaveAttribute('aria-expanded', 'true')
  expect(
    await screen.findByText(/Buying a plan does not grant access/)
  ).toBeVisible()
})

test('the public header respects the disabled pricing module even for an authorized group', async () => {
  await visit({ hidePricing: true, home: true })
  await screen.findByRole('heading', { name: 'Home' })
  await waitFor(() =>
    expect(
      screen.queryByRole('link', { name: 'Model Square' })
    ).not.toBeInTheDocument()
  )
  expect(screen.queryByRole('link', { name: 'Spicy' })).not.toBeInTheDocument()
})

test('revocation removes the entire page, including the navigation, without a new price request', async () => {
  session.group = 'apipod-18plus'
  const { get } = await visit()
  await screen.findByRole('article', { name: 'Seedance 2.5 Spicy' })
  expect(screen.getByRole('link', { name: 'Spicy' })).toBeVisible()
  expect(client.getQueryData(['pricing', 8, 'apipod-18plus'])).toBeDefined()
  expect(client.getQueryData(['pricing', 8, 'meshkey-18plus'])).toBeUndefined()
  session.group = 'default'
  await act(() => client.invalidateQueries())
  expect(await screen.findByRole('heading', { name: 'Home' })).toBeVisible()
  expect(screen.queryByText(/Spicy/i)).not.toBeInTheDocument()
  expect(useAuthStore.getState().auth.user?.group).toBe('default')
  expect(get.mock.calls.filter(([url]) => url === '/api/pricing')).toHaveLength(
    1
  )
})

test('Model Square reuses the verified prices and a pricing update refreshes both views once', async () => {
  session.group = 'apipod-18plus'
  const { user, get } = await visit()
  await user.click(await screen.findByRole('button', { name: 'Table view' }))
  const price = screen.getByRole('row', {
    name: /seedance-2.5-spicy-t2v/,
  })
  expect(price).toHaveTextContent('250 credits/s')
  const square = renderHook(usePublicPricingData, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  })
  const requests = () =>
    get.mock.calls.filter(([url]) => url === '/api/pricing')
  expect(square.result.current.groupRatio[session.group]).toBe(1)
  expect(requests()).toHaveLength(1)
  session.ratio = 2
  await act(() => invalidateModelPricing(client))
  await waitFor(() => expect(price).toHaveTextContent('500 credits/s'))
  expect(square.result.current.groupRatio[session.group]).toBe(2)
  expect(requests()).toHaveLength(2)
  square.unmount()
  session.ratio = 3
  await act(() => client.invalidateQueries({ queryKey: ['pricing'] }))
  await waitFor(() => expect(price).toHaveTextContent('750 credits/s'))
  expect(requests()).toHaveLength(3)
})

test('retrying a pricing error rechecks access before sending another request', async () => {
  const { user, get } = await visit({ pricingError: true })
  const retry = await screen.findByRole('button', { name: 'Retry' })
  expect(screen.queryByText(/Spicy/i)).not.toBeInTheDocument()
  session.group = 'default'
  await user.click(retry)
  expect(await screen.findByRole('heading', { name: 'Home' })).toBeVisible()
  expect(get.mock.calls.filter(([url]) => url === '/api/pricing')).toHaveLength(
    1
  )
})

test('switching accounts hides the previous catalog even if session permissions look identical', async () => {
  const { get } = await visit()
  await screen.findByRole('article', { name: 'Seedance 2.5 Spicy' })
  session.id = 9
  session.group = 'default'
  act(() => {
    useAuthStore.getState().auth.setUser({
      id: 9,
      username: 'another',
      role: 1,
      group: 'meshkey-18plus',
    })
  })
  expect(screen.queryByRole('article')).not.toBeInTheDocument()
  expect(await screen.findByRole('heading', { name: 'Home' })).toBeVisible()
  expect(get.mock.calls.filter(([url]) => url === '/api/pricing')).toHaveLength(
    1
  )
})

test('a mismatched account fails closed and retry shows an empty state if no matching model is enabled', async () => {
  session.id = 9
  const { user, get } = await visit({ ids: [] })
  const retry = await screen.findByRole('button', { name: 'Retry' })
  expect(screen.queryByText(/Spicy/i)).not.toBeInTheDocument()
  expect(get.mock.calls.map(([url]) => url)).not.toContain('/api/pricing')
  session.id = 8
  await user.click(retry)
  expect(await screen.findByText('No models available')).toBeVisible()
  expect(screen.queryByRole('article')).not.toBeInTheDocument()
})

test('the square starts in card view with one card per enabled family and filters by media category', async () => {
  const { user } = await visit()
  await screen.findByRole('heading', { name: 'Spicy models' })
  expect(screen.getByText('18+')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Card view' })).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  expect(screen.queryByRole('button', { name: 'Upscaling' })).toBeNull()
  const video = screen.getByRole('article', { name: 'Seedance 2.5 Spicy' })
  expect(video).toHaveTextContent('2 models')
  expect(video).toHaveTextContent('150 credits/s')
  expect(screen.getAllByRole('article')).toHaveLength(3)
  await user.click(screen.getByRole('button', { name: 'Image generation' }))
  expect(
    screen.queryByRole('article', { name: 'Seedance 2.5 Spicy' })
  ).toBeNull()
  expect(
    screen.getByRole('article', { name: 'Z Image Spicy' })
  ).toHaveTextContent('45 credits/image')
  expect(
    screen.getByRole('article', { name: 'Qwen Image Edit Spicy' })
  ).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Video generation' }))
  expect(screen.getAllByRole('article')).toHaveLength(1)
  expect(
    screen.getByRole('article', { name: 'Seedance 2.5 Spicy' })
  ).toBeVisible()
})

test('the table lists only known, enabled models with exact detail links and per-model prices', async () => {
  const { user } = await visit()
  await user.click(await screen.findByRole('button', { name: 'Table view' }))
  const table = within(screen.getByRole('table'))
  expect(table.getAllByRole('link')).toHaveLength(4)
  const text = table.getByRole('link', { name: /seedance-2.5-spicy-t2v/ })
  expect(text).toHaveAttribute('href', '/pricing/seedance-2.5-spicy-t2v')
  expect(
    table.getByRole('row', { name: /seedance-2.5-spicy-t2v/ })
  ).toHaveTextContent('250 credits/s')
  expect(table.getByRole('row', { name: /z-image-spicy/ })).toHaveTextContent(
    '45 credits/image'
  )
  expect(
    screen.queryByText(/seedream-5.5-spicy|unknown-spicy|seedance-2.5-t2v/)
  ).not.toBeInTheDocument()
  await user.click(text)
  expect(
    await screen.findByRole('heading', { name: 'Model details' })
  ).toBeVisible()
  expect(consumeCanvasDraft()).toBeNull()
})

test('a model in multiple groups uses the current account rate on the card and in the table', async () => {
  session.ratio = 2
  const { user } = await visit({
    ids: ['seedance-2.5-spicy-t2v'],
    sharedGroup: true,
  })
  expect(await screen.findByRole('article')).toHaveTextContent('500 credits/s')
  await user.click(screen.getByRole('button', { name: 'Table view' }))
  expect(
    screen.getByRole('row', { name: /seedance-2.5-spicy-t2v/ })
  ).toHaveTextContent('500 credits/s')
})

test('the filter drawer combines vendor and workflow with search, and clearing restores all families', async () => {
  const { user } = await visit()
  const search = await screen.findByRole('textbox', { name: 'Search models' })
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const filters = within(await screen.findByRole('dialog', { name: 'Filter' }))
  const alibaba = filters.getByRole('button', { name: /^Alibaba/ })
  await user.click(alibaba)
  expect(alibaba).toHaveAttribute('aria-pressed', 'true')
  await user.click(filters.getByRole('button', { name: /^Image to Image/ }))
  await user.keyboard('{Escape}')
  expect(await screen.findByRole('article')).toHaveAccessibleName(
    'Qwen Image Edit Spicy'
  )
  await user.type(search, 'SEEDANCE')
  expect(await screen.findByText('No models found')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Clear all filters' }))
  expect(search).toHaveValue('')
  await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(3))
})

test('selecting Reference Video by keyboard opens the exact variant in Canvas', async () => {
  const { user } = await visit()
  const reference = await screen.findByRole('button', {
    name: /Seedance 2.5 Spicy.*Reference Video/,
  })
  reference.focus()
  await user.keyboard('{Enter}')
  expect(await screen.findByRole('heading', { name: 'Canvas' })).toBeVisible()
  expect(consumeCanvasDraft()).toMatchObject({
    kind: 'video',
    model: 'seedance-2.5-spicy-r2v',
    details: true,
  })
})

test('a search for an exact ID narrows the family and keeps that model for the trial', async () => {
  const { user } = await visit()
  const search = await screen.findByRole('textbox', { name: 'Search models' })
  await user.type(search, 'SEEDANCE-2.5-SPICY-R2V')
  await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1))
  const family = within(screen.getByRole('article'))
  expect(family.getByText('1 model')).toBeVisible()
  expect(family.queryByRole('button', { name: /Text to Video/ })).toBeNull()
  await user.click(family.getByRole('button', { name: /Try model/ }))
  expect(consumeCanvasDraft()).toMatchObject({
    kind: 'video',
    model: 'seedance-2.5-spicy-r2v',
    details: false,
  })
})
