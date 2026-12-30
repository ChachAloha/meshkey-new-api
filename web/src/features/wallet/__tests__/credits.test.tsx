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

async function openCredits(
  subscriptions: unknown,
  plans: unknown[] = [],
  payment: Record<string, unknown> = {}
) {
  const responses: Record<string, unknown> = {
    '/api/subscription/self': { subscription_only: true, subscriptions },
    '/api/subscription/plans': plans,
    '/api/user/topup/info': payment,
  }
  const get = vi.spyOn(api, 'get').mockImplementation(async (path) => ({
    data: {
      success: true,
      data: responses[path] ?? {},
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

it('offers creative tools without loading a payment gateway when no plans are published', async () => {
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
    get.mock.calls
      .map(([url]) => url)
      .filter((url) => url !== '/api/status')
      .sort()
  ).toEqual(['/api/subscription/plans', '/api/subscription/self'])
  expect(post).not.toHaveBeenCalled()
})

const firstPlan = {
  id: 10,
  title: 'Plan 1',
  enabled: true,
  duration_unit: 'month',
  duration_value: 1,
  quota_reset_period: 'never',
  max_purchase_per_user: 0,
  total_amount: 20_000_000,
  price_amount: 39.99,
  sort_order: 20,
  currency: 'USD',
  stripe_price_id: 'price_first',
}

it('shows exact USD prices and credits only for published plans and cannot pay before approval', async () => {
  const { post } = await openCredits(
    [],
    [
      { plan: firstPlan },
      {
        plan: {
          ...firstPlan,
          id: 12,
          title: 'Plan 2',
          total_amount: 55_000_000,
          price_amount: 99.99,
        },
      },
      { plan: { ...firstPlan, id: 14, title: 'Old plan', enabled: false } },
    ],
    { payment_compliance_confirmed: false, enable_stripe_topup: true }
  )
  expect(await screen.findByText('$39.99')).toBeVisible()
  expect(screen.queryByText('$1 = 1,000 credits')).not.toBeInTheDocument()
  expect(screen.getAllByText('1 month · No Reset')).toHaveLength(2)
  expect(screen.getByText('积分 40,000')).toBeVisible()
  expect(screen.getByText('$99.99')).toBeVisible()
  expect(screen.getByText('积分 110,000')).toBeVisible()
  expect(screen.queryByText('Old plan')).not.toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: 'Subscribe Now' })
  ).not.toBeInTheDocument()
  expect(post).not.toHaveBeenCalled()
})

it('shows a single purchase rate when all plans match the base conversion', async () => {
  await openCredits([], [{ plan: { ...firstPlan, price_amount: 40 } }])
  expect(await screen.findByText('$1 = 1,000 credits')).toBeVisible()
})

it('submits only the selected plan ID after the payment provider is explicitly chosen', async () => {
  const user = userEvent.setup()
  const open = vi.spyOn(window, 'open').mockReturnValue(null)
  const { post } = await openCredits([], [{ plan: firstPlan }], {
    payment_compliance_confirmed: true,
    enable_stripe_topup: true,
    enable_online_topup: true,
    pay_methods: [{ type: 'waffo_pancake' }, { type: 'stripe' }],
  })
  post.mockResolvedValueOnce({
    data: {
      message: 'success',
      data: { pay_link: 'https://example.test/pay' },
    },
  })
  await user.click(await screen.findByRole('button', { name: 'Subscribe Now' }))
  const dialog = within(await screen.findByRole('dialog'))
  expect(dialog.queryByRole('button', { name: 'Pay' })).not.toBeInTheDocument()
  expect(post).not.toHaveBeenCalled()
  await user.click(dialog.getByRole('button', { name: 'Stripe' }))
  await waitFor(() =>
    expect(open).toHaveBeenCalledWith('https://example.test/pay', '_blank')
  )
  expect(post).toHaveBeenCalledExactlyOnceWith('/api/subscription/stripe/pay', {
    plan_id: 10,
  })
})

it('opens the configured subscription checkout for review and never offers a wallet payment', async () => {
  const user = userEvent.setup()
  useSystemConfigStore
    .getState()
    .setConfig({ currency: DEFAULT_CURRENCY_CONFIG })
  const { post } = await openCredits(
    [],
    [
      { plan: { ...firstPlan, allow_balance_pay: true } },
      { plan: { ...firstPlan, title: 'Manual', id: 12, stripe_price_id: '' } },
    ],
    { payment_compliance_confirmed: true, enable_stripe_topup: true }
  )
  await user.click(await screen.findByRole('button', { name: 'Subscribe Now' }))
  const dialog = within(await screen.findByRole('dialog'))
  expect(dialog.getByText('$39.99')).toBeVisible()
  expect(dialog.getByText('40,000 credits')).toBeVisible()
  expect(dialog.getByRole('button', { name: 'Stripe' })).toBeEnabled()
  expect(dialog.queryByText('Pay with Balance')).not.toBeInTheDocument()
  expect(post).not.toHaveBeenCalled()
  await user.keyboard('{Escape}')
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
