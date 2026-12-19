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
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'
import {
  DEFAULT_CURRENCY_CONFIG,
  useSystemConfigStore,
} from '@/stores/system-config-store'

import { Credits } from '../credits'

let client: QueryClient
const sample = {
  id: 12,
  plan_id: 1,
  user_id: 8,
  amount_total: 500000,
  amount_used: 100000,
  status: 'active',
  start_time: 1,
  end_time: Math.floor(Date.now() / 1000) + 7200,
}

beforeEach(() => {
  client = new QueryClient()
  client.setQueryData(['status'], { subscription_only: true })
  useAuthStore.getState().auth.setUser({ id: 8, username: 'creator', role: 1 })
  useSystemConfigStore.getState().setConfig({
    currency: {
      ...DEFAULT_CURRENCY_CONFIG,
      quotaDisplayType: 'CUSTOM',
      customCurrencyExchangeRate: 1000,
      customCurrencySymbol: '积分',
    },
  })
})

afterEach(() => {
  cleanup()
  client.clear()
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  localStorage.clear()
})

async function openCredits(subscriptions: unknown) {
  const get = vi.spyOn(api, 'get').mockImplementation(async (path) => ({
    data: {
      success: true,
      data:
        path === '/api/subscription/self'
          ? { subscription_only: true, subscriptions }
          : {},
    },
  }))
  const post = vi
    .spyOn(api, 'post')
    .mockRejectedValue(new Error('Unexpected payment request'))
  const router = createRouter({
    routeTree: createRootRoute({ component: Credits }),
    history: createMemoryHistory({ initialEntries: ['/?show_history=true'] }),
  })
  await router.load()
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  return { get, post }
}

it('offers creative tools without invoking payment, top-up or plans when no credits are assigned', async () => {
  const { get, post } = await openCredits([])
  expect(await screen.findByText('No active subscription')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Canvas' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Usage Logs' })).toHaveAttribute(
    'href',
    '/usage-logs/common'
  )
  expect(
    screen.queryByText(/subscribe now|top.?up|pay with balance|redeem/i)
  ).not.toBeInTheDocument()
  expect(
    get.mock.calls.map(([url]) => url).filter((url) => url !== '/api/status')
  ).toEqual(['/api/subscription/self'])
  expect(post).not.toHaveBeenCalled()
})

it('shows the largest usable allowance, excludes other accounts, and refreshes when access changes', async () => {
  const user = userEvent.setup()
  const { get, post } = await openCredits([
    { subscription: sample },
    { subscription: { ...sample, id: 13, amount_used: 300000 } },
    { subscription: { ...sample, user_id: 7, amount_total: 0 } },
  ])
  expect((await screen.findAllByText('积分 800')).length).toBeGreaterThan(0)
  expect(screen.getByText('积分 400')).toBeVisible()
  expect(screen.queryByText('积分 1,200')).not.toBeInTheDocument()
  expect(screen.queryByText('Unlimited')).not.toBeInTheDocument()
  expect(screen.getAllByRole('progressbar')).toHaveLength(2)
  get.mockResolvedValueOnce({
    data: { success: true, data: { subscriptions: [] } },
  })
  await user.click(screen.getByRole('button', { name: 'Refresh' }))
  expect(await screen.findByText('No active subscription')).toBeVisible()
  expect(post).not.toHaveBeenCalled()
})

it('reports a failed loading attempt separately from a missing plan and lets the user retry', async () => {
  const { get } = await openCredits(null)
  const retry = await screen.findByRole('button', { name: 'Retry' })
  expect(screen.queryByText('No active subscription')).not.toBeInTheDocument()
  get.mockResolvedValueOnce({
    data: {
      success: true,
      data: {
        subscriptions: [{ subscription: { ...sample, amount_total: 0 } }],
      },
    },
  })
  await userEvent.click(retry)
  expect((await screen.findAllByText('Unlimited')).length).toBeGreaterThan(0)
})

it('shows the reset date instead of offering a purchase when an allowance is exhausted', async () => {
  const { post } = await openCredits([
    {
      subscription: {
        ...sample,
        amount_used: 500000,
        next_reset_time: sample.end_time - 60,
      },
    },
  ])
  expect(await screen.findByRole('status')).toHaveTextContent(
    /No credits remaining/
  )
  expect(screen.getByText(/Next reset/)).toBeVisible()
  expect(screen.getByRole('progressbar')).toHaveAttribute(
    'aria-valuenow',
    '100'
  )
  expect(
    screen.queryByRole('button', { name: 'Subscribe Now' })
  ).not.toBeInTheDocument()
  expect(post).not.toHaveBeenCalled()
})

it('respects disabled creative and log modules without falling back to checkout', async () => {
  client.setQueryData(['status'], {
    subscription_only: true,
    HeaderNavModules: JSON.stringify({
      pricing: { enabled: false, requireAuth: false },
    }),
    SidebarModulesAdmin: JSON.stringify({
      chat: { enabled: false },
      console: { enabled: false },
    }),
  })
  const { post } = await openCredits([])
  expect(await screen.findByText('No active subscription')).toBeVisible()
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: 'Canvas' })
  ).not.toBeInTheDocument()
  expect(post).not.toHaveBeenCalled()
})
