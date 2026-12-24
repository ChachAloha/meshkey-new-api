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
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'
import {
  DEFAULT_CURRENCY_CONFIG,
  useSystemConfigStore,
} from '@/stores/system-config-store'

import { Canvas } from '../index'

const success = (data: unknown) => ({ data: { success: true, data } })
const quote = {
  quota: 500000,
  balance: 0,
  unlimited: true,
  fallback: false,
  quote_id: 'hold',
  expires_at: Math.floor(Date.now() / 1000) + 3600,
}
const subscription = {
  id: 1,
  plan_id: 1,
  user_id: 8,
  status: 'active',
  start_time: 1,
  end_time: quote.expires_at,
  amount_total: 2000000,
  amount_used: 500000,
}

let client: QueryClient
beforeEach(() => {
  useAuthStore.getState().auth.setUser({ id: 8, username: 'creator', role: 1 })
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})
afterEach(() => {
  cleanup()
  client.clear()
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  window.localStorage.clear()
})

async function requestQuote(plans: (typeof subscription)[]) {
  vi.spyOn(api, 'get').mockImplementation(async (url) => {
    switch (url) {
      case '/api/user/self':
        return success({ id: 8, quota: 50000000, group: 'default' })
      case '/api/pricing':
        return success([])
      case '/api/user/models':
        return success(['gpt-image-2'])
      case '/api/subscription/self':
        return success({
          subscriptions: plans.map((plan) => ({ subscription: plan })),
        })
      default:
        throw new Error(`Unexpected request ${url}`)
    }
  })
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
  const user = userEvent.setup()
  await user.type(
    await screen.findByRole('textbox', { name: 'Creative prompt' }),
    'Sky'
  )
  const generate = screen.getByRole('button', { name: 'Generate' })
  await waitFor(() => expect(generate).toBeEnabled())
  await user.click(generate)
  return user
}

test('shows the quoted hold and the remaining plan balance in the configured credits', async () => {
  useSystemConfigStore.getState().setConfig({
    currency: {
      ...DEFAULT_CURRENCY_CONFIG,
      quotaDisplayType: 'CUSTOM',
      customCurrencySymbol: '积分',
      customCurrencyExchangeRate: 1000,
    },
  })
  vi.spyOn(api, 'post').mockResolvedValueOnce(
    success({ ...quote, quota: 5000, balance: 1500000, unlimited: false })
  )
  await requestQuote([subscription])
  const dialog = within(await screen.findByRole('alertdialog'))
  expect(dialog.getByText('积分 10')).toBeVisible()
  expect(dialog.getByText('积分 3,000')).toBeVisible()
  expect(dialog.queryByText(/\$/)).not.toBeInTheDocument()
})

test('uses an unlimited plan at confirmation even when its numeric remainder is zero', async () => {
  vi.spyOn(api, 'post').mockResolvedValueOnce(success(quote))
  await requestQuote([{ ...subscription, amount_total: 0 }])
  const dialog = within(await screen.findByRole('alertdialog'))
  expect(dialog.getByText('Available subscription credits')).toBeVisible()
  expect(dialog.getByText('Unlimited')).toBeVisible()
  expect(
    dialog.getByRole('button', { name: 'Confirm and generate' })
  ).toBeEnabled()
  expect(screen.queryByText('Balance')).not.toBeInTheDocument()
  expect(screen.queryByText('$100')).not.toBeInTheDocument()
})

test('shows the highest single plan, and blocks a quote that no plan can cover', async () => {
  vi.spyOn(api, 'post').mockResolvedValueOnce(
    success({ ...quote, quota: 2000000, balance: 1500000, unlimited: false })
  )
  await requestQuote([
    subscription,
    { ...subscription, id: 2, amount_used: 1000000 },
  ])
  const dialog = within(await screen.findByRole('alertdialog'))
  expect(screen.getByText('Most credits left in one plan')).toBeInTheDocument()
  expect(screen.getAllByText('3,000 credits')).toHaveLength(2)
  expect(dialog.getByText('4,000 credits')).toBeVisible()
  expect(dialog.queryByText(/\$/)).not.toBeInTheDocument()
  expect(
    dialog.getByRole('button', { name: 'Confirm and generate' })
  ).toBeDisabled()
  expect(dialog.getByRole('link', { name: 'View credits' })).toHaveAttribute(
    'href',
    '/wallet'
  )
})

test('shows account credits and explains how to request access when a quote requires a subscription', async () => {
  vi.spyOn(api, 'post').mockResolvedValueOnce({
    data: { success: false, code: 'subscription_required' },
  })
  await requestQuote([])
  const alert = within(await screen.findByRole('alert'))
  expect(screen.getByText('No active subscription')).toBeVisible()
  expect(alert.getByText(/Contact the administrator for access/)).toBeVisible()
  expect(alert.getByRole('link', { name: 'View credits' })).toHaveAttribute(
    'href',
    '/wallet'
  )
})

test('links to subscriptions if the remaining credits change before confirmation', async () => {
  vi.spyOn(api, 'post')
    .mockResolvedValueOnce(
      success({ ...quote, balance: 1500000, unlimited: false })
    )
    .mockRejectedValueOnce({
      isAxiosError: true,
      response: { data: { code: 'subscription_insufficient' } },
    })
  const user = await requestQuote([subscription])
  await user.click(
    await screen.findByRole('button', { name: 'Confirm and generate' })
  )
  const alert = within(await screen.findByRole('alert'))
  expect(
    alert.getByText('No single plan has enough credits for this task.')
  ).toBeVisible()
  expect(alert.getByRole('link', { name: 'View credits' })).toHaveAttribute(
    'href',
    '/wallet'
  )
})
