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
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import {
  DEFAULT_CURRENCY_CONFIG,
  useSystemConfigStore,
} from '@/stores/system-config-store'

import { SubscriptionsMutateDrawer } from '../subscriptions-mutate-drawer'
import { SubscriptionsProvider } from '../subscriptions-provider'

let client: QueryClient
beforeEach(() => {
  client = new QueryClient()
  client.setQueryData(['system-options'], {
    success: true,
    data: [
      { key: 'payment_setting.compliance_confirmed', value: 'true' },
      { key: 'payment_setting.compliance_terms_version', value: 'v1' },
    ],
  })
})

afterEach(() => {
  cleanup()
  client.clear()
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  localStorage.clear()
  vi.restoreAllMocks()
})

function openNewPlan(plans: unknown[] = []) {
  vi.spyOn(api, 'get').mockImplementation(async (path) => ({
    data: {
      success: true,
      data: path === '/api/subscription/admin/plans' ? plans : [],
    },
  }))
  const post = vi
    .spyOn(api, 'post')
    .mockResolvedValue({ data: { success: true } })
  render(
    <QueryClientProvider client={client}>
      <SubscriptionsProvider>
        <SubscriptionsMutateDrawer open onOpenChange={vi.fn()} />
      </SubscriptionsProvider>
    </QueryClientProvider>
  )
  return post
}

it.each([
  {
    title: 'Plan 1',
    price: 39.99,
    total: 20_000_000,
    sort: 20,
    credits: 40_000,
  },
  {
    title: 'Plan 2',
    price: 99.99,
    total: 55_000_000,
    sort: 10,
    credits: 110_000,
  },
])(
  'submits $price USD with exactly $credits credits and no group change only after review',
  async ({ title, price, total, sort, credits }) => {
    const user = userEvent.setup()
    useSystemConfigStore.getState().setConfig({
      currency: {
        ...DEFAULT_CURRENCY_CONFIG,
        quotaDisplayType: 'CUSTOM',
        customCurrencyExchangeRate: 1000,
        customCurrencySymbol: '积分',
      },
    })
    const post = openNewPlan()
    const choice = await screen.findByRole('button', {
      name: new RegExp(title),
    })
    await waitFor(() => expect(choice).toBeEnabled())
    await user.click(choice)
    expect(screen.getByRole('textbox', { name: 'Plan Title' })).toHaveValue(
      title
    )
    expect(screen.getByRole('spinbutton', { name: 'Plan Price' })).toHaveValue(
      price
    )
    expect(screen.getByRole('spinbutton', { name: /Quota/ })).toHaveValue(
      credits
    )
    expect(post).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/api/subscription/admin/plans', {
        plan: expect.objectContaining({
          title,
          price_amount: price,
          currency: 'USD',
          total_amount: total,
          sort_order: sort,
          allow_balance_pay: false,
          allow_wallet_overflow: false,
          upgrade_group: '',
          downgrade_group: '',
          duration_value: 1,
          duration_unit: 'month',
          quota_reset_period: 'never',
          enabled: true,
        }),
      })
    )
  }
)

it('disables an existing preset even when unpublished and preserves pending edits', async () => {
  const user = userEvent.setup()
  const post = openNewPlan([
    { plan: { id: 11, title: 'Plan 1', enabled: false } },
  ])
  const second = await screen.findByRole('button', { name: /Plan 2/ })
  await waitFor(() => expect(second).toBeEnabled())
  expect(screen.getByRole('button', { name: /Plan 1/ })).toBeDisabled()
  await user.type(screen.getByRole('textbox', { name: 'Plan Title' }), 'Custom')
  expect(second).toBeDisabled()
  expect(post).not.toHaveBeenCalled()
})

it('keeps the preset grant when the quota base and local currency change', async () => {
  const user = userEvent.setup()
  useSystemConfigStore.getState().setConfig({
    currency: {
      ...DEFAULT_CURRENCY_CONFIG,
      quotaDisplayType: 'CNY',
      quotaPerUnit: 100000,
      usdExchangeRate: 7.3,
    },
  })
  const post = openNewPlan()
  const choice = await screen.findByRole('button', { name: /Plan 1/ })
  await waitFor(() => expect(choice).toBeEnabled())
  await user.click(choice)
  expect(choice).toHaveTextContent('40,000 credits')
  await user.click(screen.getByRole('button', { name: 'Save changes' }))
  await waitFor(() =>
    expect(post).toHaveBeenCalledWith('/api/subscription/admin/plans', {
      plan: expect.objectContaining({
        price_amount: 39.99,
        total_amount: 4_000_000,
      }),
    })
  )
})
