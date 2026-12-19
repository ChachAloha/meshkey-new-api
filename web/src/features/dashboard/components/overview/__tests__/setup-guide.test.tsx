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
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'
import { useSystemConfigStore } from '@/stores/system-config-store'

import { OverviewDashboard } from '../overview-dashboard'

const storageKey = 'dashboard_overview_setup_guide_expanded'
let client: QueryClient
let keyLookupError: Error | null
let subscriptionOnly: boolean
let plan: { amount_total: number; amount_used: number } | undefined
let sidebarModules: Record<string, unknown>
let pricingEnabled: boolean
let models: string[]

beforeEach(() => {
  window.localStorage.clear()
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  useAuthStore.getState().auth.setUser({
    id: 1,
    username: 'dashboard-user',
    role: 1,
    quota: 1000000,
    used_quota: 1000,
    request_count: 1,
  })
  client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  keyLookupError = null
  subscriptionOnly = false
  plan = undefined
  sidebarModules = {}
  pricingEnabled = true
  models = ['gpt-image-2']
  vi.spyOn(api, 'get').mockImplementation(async (url) => {
    switch (url) {
      case '/api/token/?p=1&size=10':
        if (keyLookupError) throw keyLookupError
        return {
          data: {
            success: true,
            data: {
              items: [{ id: 1, name: 'App key', key: 'masked', status: 1 }],
            },
          },
        }
      case '/api/subscription/self': {
        const subscription = {
          id: 1,
          plan_id: 1,
          user_id: 1,
          status: 'active',
          start_time: 1,
          end_time: 4102444800,
          ...plan,
        }
        const subscriptions = plan ? [{ subscription }] : []
        return { data: { success: true, data: { subscriptions } } }
      }
      case '/api/status':
        return {
          data: {
            data: {
              subscription_only: subscriptionOnly,
              SidebarModulesAdmin: JSON.stringify(sidebarModules),
              HeaderNavModules: JSON.stringify({
                pricing: { enabled: pricingEnabled },
              }),
              api_info_enabled: false,
              announcements_enabled: false,
              faq_enabled: false,
              uptime_kuma_enabled: false,
            },
          },
        }
      case '/api/user/models':
        return { data: { success: true, data: models } }
      case '/api/data/self':
        return { data: { success: true, data: [] } }
      default:
        throw new Error(`Unexpected dashboard request: ${url}`)
    }
  })
})

afterEach(() => {
  cleanup()
  client.clear()
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  window.localStorage.clear()
})

async function renderOverview() {
  const router = createRouter({
    routeTree: createRootRoute({ component: OverviewDashboard }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  await router.load()
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}

describe('overview setup guide', () => {
  it('offers the media workflow and reports missing subscription credits even when the wallet is funded', async () => {
    subscriptionOnly = true
    await renderOverview()
    expect(await screen.findByText('No active subscription')).toBeVisible()
    expect(
      await screen.findByRole('button', { name: /^Model Square/ })
    ).toHaveAttribute('href', '/pricing')
    expect(screen.getByRole('button', { name: 'Canvas' })).toBeVisible()
    expect(screen.getByRole('button', { name: /^Usage Logs/ })).toHaveAttribute(
      'href',
      '/usage-logs'
    )
    expect(screen.getByRole('button', { name: /^API Keys/ })).toHaveAttribute(
      'href',
      '/keys'
    )
    expect(
      screen.getByRole('button', { name: 'View credits' })
    ).toHaveAttribute('href', '/wallet')
    expect(
      await screen.findByText(/curl .*meshkey\/v1\/images\/generations/)
    ).toBeVisible()
    expect(screen.queryByText('Add credits')).not.toBeInTheDocument()
    expect(screen.queryByText('Subscription Plans')).not.toBeInTheDocument()
    expect(screen.queryByText('Credit remaining')).not.toBeInTheDocument()
    expect(screen.queryByText('Runway')).not.toBeInTheDocument()
  })

  it.each([
    { total: 2000000, used: 500000, display: '3,000 credits' },
    { total: 2000000, used: 2000000, display: '0 credits' },
    { total: 0, used: 2000000, display: 'Unlimited' },
  ])(
    'shows $display for an active subscription even when the wallet is empty',
    async ({ total, used, display }) => {
      subscriptionOnly = true
      plan = { amount_total: total, amount_used: used }
      useAuthStore
        .getState()
        .auth.setUser({ id: 1, username: 'creator', role: 1, quota: 0 })
      await renderOverview()
      const credits = await screen.findByRole('status', {
        name: 'Most credits left in one plan',
      })
      await waitFor(() => expect(credits).toHaveTextContent(display))
      expect(screen.queryByText('Balance depleted')).not.toBeInTheDocument()
      expect(
        screen.queryByText('No active subscription')
      ).not.toBeInTheDocument()
    }
  )

  it('hides disabled destinations and API examples without hiding the remaining usage link', async () => {
    subscriptionOnly = true
    sidebarModules = { chat: { playground: false }, personal: { topup: false } }
    pricingEnabled = false
    useAuthStore.getState().auth.setUser({
      id: 1,
      username: 'creator',
      role: 1,
      sidebar_modules: JSON.stringify({ console: { token: false } }),
    })
    await renderOverview()
    await screen.findByRole('button', { name: 'Hide setup guide' })
    expect(
      await screen.findByRole('button', { name: /^Usage Logs/ })
    ).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Canvas' })
    ).not.toBeInTheDocument()
    expect(screen.queryByText('Model Square')).not.toBeInTheDocument()
    expect(screen.queryByText('View credits')).not.toBeInTheDocument()
    expect(screen.queryByText('API Keys')).not.toBeInTheDocument()
    expect(screen.queryByText('First API request')).not.toBeInTheDocument()
    expect(api.get).not.toHaveBeenCalledWith('/api/token/?p=1&size=10')
  })

  it('omits the guide and its toggles when every destination is hidden', async () => {
    subscriptionOnly = true
    sidebarModules = {
      chat: { playground: false },
      console: { token: false, log: false },
      personal: { topup: false },
    }
    pricingEnabled = false
    await renderOverview()
    expect(await screen.findByText('No active subscription')).toBeVisible()
    expect(
      screen.queryByRole('button', { name: /setup guide/i })
    ).not.toBeInTheDocument()
    expect(screen.queryByText('Usage Logs')).not.toBeInTheDocument()
  })

  it('keeps only enabled shortcuts and no payment checklist when the media guide is collapsed', async () => {
    subscriptionOnly = true
    sidebarModules = { console: { log: false } }
    const user = userEvent.setup()
    await renderOverview()
    await user.click(
      await screen.findByRole('button', { name: 'Hide setup guide' })
    )
    expect(
      screen.getByRole('button', { name: 'Show setup guide' })
    ).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('button', { name: 'Canvas' })).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'Model Square' })
    ).toHaveAttribute('href', '/pricing')
    expect(screen.getByRole('button', { name: 'My credits' })).toHaveAttribute(
      'href',
      '/wallet'
    )
    expect(screen.queryByText('Usage Logs')).not.toBeInTheDocument()
    expect(screen.queryByText(/Setup progress:/)).not.toBeInTheDocument()
  })

  it('does not suggest an unavailable image request when the account has only text models', async () => {
    subscriptionOnly = true
    models = ['text-only']
    await renderOverview()
    await screen.findByRole('button', { name: 'Hide setup guide' })
    expect(
      await screen.findByRole('button', { name: /^API Keys/ })
    ).toBeVisible()
    expect(screen.queryByText('First API request')).not.toBeInTheDocument()
  })

  it('shows a MeshKey media request for an available image model', async () => {
    useAuthStore
      .getState()
      .auth.setUser({ id: 1, username: 'creator', role: 1 })
    await renderOverview()
    expect(
      await screen.findByText(/curl .*meshkey\/v1\/images\/generations/)
    ).toBeVisible()
    expect(screen.getByText(/"model":"gpt-image-2","prompt"/)).toBeVisible()
  })

  it('shows usage first and only a header entry when setup is complete', async () => {
    await renderOverview()

    const toggle = await screen.findByRole('button', { name: 'Setup guide' })
    expect(screen.getByRole('button', { name: 'Canvas' })).toBeVisible()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(
      screen.getAllByRole('heading').map((heading) => heading.textContent)
    ).toEqual(['Overview', 'Usage at a glance'])
    expect(screen.queryByText('Setup guide complete')).not.toBeInTheDocument()
    expect(screen.queryByText('Setup progress: 3/3')).not.toBeInTheDocument()
    for (const name of ['API Keys', 'Channels', 'Usage Logs', 'Pricing']) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument()
    }
    const panel = document.querySelector(
      `[id="${toggle.getAttribute('aria-controls')}"]`
    )
    expect(panel).toBeInTheDocument()
    expect(panel).not.toBeVisible()
  })

  it('toggles the completed guide with the keyboard and restores focus after hiding it', async () => {
    const user = userEvent.setup()
    await renderOverview()
    const toggle = await screen.findByRole('button', { name: 'Setup guide' })

    await user.tab()
    expect(toggle).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(
      document.querySelector(`[id="${toggle.getAttribute('aria-controls')}"]`)
    ).toBeVisible()
    expect(
      screen.getByRole('heading', {
        name: 'Build on your API gateway in minutes',
      })
    ).toBeVisible()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^API Keys/ })).toBeVisible()
    )

    await user.keyboard(' ')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveFocus()
    await user.click(toggle)
    await user.click(screen.getByRole('button', { name: 'Hide setup guide' }))
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveFocus()
  })

  it('restores the completed guide preference after remounting', async () => {
    const user = userEvent.setup()
    const first = await renderOverview()
    await user.click(await screen.findByRole('button', { name: 'Setup guide' }))
    first.unmount()

    const second = await renderOverview()
    expect(
      await screen.findByRole('button', { name: 'Setup guide' })
    ).toHaveAttribute('aria-expanded', 'true')
    await user.click(screen.getByRole('button', { name: 'Hide setup guide' }))
    second.unmount()

    await renderOverview()
    expect(
      await screen.findByRole('button', { name: 'Setup guide' })
    ).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Setup guide complete')).not.toBeInTheDocument()
  })

  it('keeps the existing progress banner when an incomplete guide is manually collapsed', async () => {
    const user = userEvent.setup()
    useAuthStore
      .getState()
      .auth.setUser({ id: 1, username: 'new-user', role: 1 })
    await renderOverview()

    await user.click(
      await screen.findByRole('button', { name: 'Hide setup guide' })
    )
    expect(screen.getByText('Setup progress: 1/3')).toBeVisible()
    expect(
      screen.getByText('Setup guide is collapsed. Expand it anytime.')
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'API Keys' })).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Setup guide' })
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Show setup guide' }))
    expect(
      screen.getByRole('button', { name: 'Hide setup guide' })
    ).toBeVisible()
  })

  it('removes the collapsed progress banner when the remaining setup step completes', async () => {
    useAuthStore.getState().auth.setUser({
      id: 1,
      username: 'dashboard-user',
      role: 1,
      quota: 1000000,
    })
    window.localStorage.setItem(storageKey, 'collapsed')
    await renderOverview()
    expect(await screen.findByText('Setup progress: 2/3')).toBeVisible()

    act(() => {
      useAuthStore.getState().auth.setUser({
        id: 1,
        username: 'dashboard-user',
        role: 1,
        quota: 1000000,
        request_count: 1,
      })
    })
    expect(
      await screen.findByRole('button', { name: 'Setup guide' })
    ).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText(/Setup progress:/)).not.toBeInTheDocument()
  })

  it('does not show a completed setup entry when the key lookup fails', async () => {
    keyLookupError = new Error('Key lookup unavailable')
    await renderOverview()

    expect(
      await screen.findByRole('button', { name: 'Hide setup guide' })
    ).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Setup guide' })
    ).not.toBeInTheDocument()
  })
})
