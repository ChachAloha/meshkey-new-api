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
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createInstance } from 'i18next'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { beforeEach, expect, it, vi } from 'vitest'

import type { PlanPayload } from '@/features/subscriptions/types'
import { BillingHistoryDialog } from '@/features/wallet/components/dialogs/billing-history-dialog'
import en from '@/i18n/locales/en.json'
import zh from '@/i18n/locales/zh.json'
import { api } from '@/lib/api'
import {
  DEFAULT_CURRENCY_CONFIG,
  useSystemConfigStore,
} from '@/stores/system-config-store'

import { RechargeFormCard } from '../components/recharge-form-card'
import { SubscriptionPlansCard } from '../components/subscription-plans-card'

const i18n = createInstance()

beforeEach(async () => {
  await i18n.use(initReactI18next).init({
    lng: 'zh',
    fallbackLng: false,
    nsSeparator: false,
    resources: { en, zh },
    interpolation: { escapeValue: false },
  })
})

async function renderSubscriptionPlans(plans: PlanPayload[]) {
  await i18n.changeLanguage('en')
  vi.spyOn(api, 'get').mockImplementation(async (path) => ({
    data: {
      success: true,
      data:
        path === '/api/subscription/self'
          ? {
              subscription_only: true,
              billing_preference: 'subscription_only',
              subscriptions: [],
              all_subscriptions: [],
            }
          : plans,
    },
  }))
  render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={new QueryClient()}>
        <SubscriptionPlansCard topupInfo={null} userQuota={500000} />
      </QueryClientProvider>
    </I18nextProvider>
  )
}

it('explains the subscription requirement even before the first plan is published', async () => {
  await renderSubscriptionPlans([])
  expect(await screen.findByText('No plans available')).toBeVisible()
  expect(screen.getByText('Subscription Only')).toBeVisible()
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
})

it('shows custom subscription quota on the card and the actual amount due at checkout', async () => {
  const user = userEvent.setup()
  const subtitle =
    'Remaining points expire at midnight on the first day of each month.'
  const { config, setConfig } = useSystemConfigStore.getState()
  setConfig({ currency: DEFAULT_CURRENCY_CONFIG })
  try {
    await renderSubscriptionPlans([
      {
        plan: {
          id: 1,
          title: 'Annual plan',
          subtitle,
          duration_unit: 'year',
          duration_value: 1,
          quota_reset_period: 'monthly',
          total_amount: 2500000,
          price_amount: 90,
          allow_balance_pay: false,
        },
      },
    ])
    expect(await screen.findByText('$90.00')).toBeVisible()
    act(() =>
      setConfig({
        currency: {
          ...DEFAULT_CURRENCY_CONFIG,
          quotaDisplayType: 'CUSTOM',
          customCurrencySymbol: '积分',
          customCurrencyExchangeRate: 1000,
        },
      })
    )
    expect(screen.getByText('积分 5,000')).toBeVisible()
    expect(screen.queryByText('$90.00')).not.toBeInTheDocument()
    expect(screen.getByText(subtitle)).not.toHaveClass('truncate')
    await user.click(screen.getByRole('button', { name: 'Subscribe Now' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText('积分 5,000')).toBeVisible()
    expect(dialog.getByText('$90.00')).toBeVisible()
    expect(dialog.queryByText('Required')).not.toBeInTheDocument()
    expect(dialog.queryByText('Available')).not.toBeInTheDocument()
    expect(
      dialog.queryByRole('button', { name: 'Pay with Balance' })
    ).not.toBeInTheDocument()
    expect(dialog.getByText(/No payment methods available/)).toBeVisible()
  } finally {
    act(() => setConfig({ currency: config.currency }))
  }
})

it('keeps balance checkout available for plans that allow it', async () => {
  const user = userEvent.setup()
  await renderSubscriptionPlans([
    {
      plan: {
        id: 2,
        title: 'Monthly plan',
        duration_unit: 'month',
        duration_value: 1,
        quota_reset_period: 'never',
        price_amount: 1,
        allow_balance_pay: true,
      },
    },
  ])
  await user.click(await screen.findByRole('button', { name: 'Subscribe Now' }))
  const dialog = within(await screen.findByRole('dialog'))
  expect(dialog.getByRole('button', { name: 'Pay with Balance' })).toBeEnabled()
  expect(
    dialog.queryByText(/No payment methods available/)
  ).not.toBeInTheDocument()
})

it('translates billing history statuses and updates them when the language changes', async () => {
  vi.spyOn(api, 'get').mockResolvedValue({
    data: {
      success: true,
      data: {
        total: 3,
        items: ['success', 'pending', 'expired'].map((status, id) => ({
          id,
          status,
          amount: 10,
          money: 10,
          trade_no: `order-${id}`,
          payment_method: 'stripe',
          create_time: 1,
        })),
      },
    },
  })
  render(
    <I18nextProvider i18n={i18n}>
      <BillingHistoryDialog open onOpenChange={vi.fn()} />
    </I18nextProvider>
  )
  await screen.findByText('order-0')
  for (const label of ['成功', '待确认', '已过期']) {
    expect(screen.getByText(label)).toBeVisible()
  }
  await act(() => i18n.changeLanguage('en'))
  for (const label of ['Success', 'Pending', 'Expired']) {
    expect(screen.getByText(label)).toBeVisible()
  }
})

it.each([
  { priceRatio: 7.3, paid: '584', saved: '146', full: '146' },
  { priceRatio: 0.000123, paid: '0.0098', saved: '0.0025', full: '0.0025' },
])(
  'translates recharge presets and minimum amount without changing precision at price ratio $priceRatio',
  async ({ priceRatio, paid, saved, full }) => {
    render(
      <I18nextProvider i18n={i18n}>
        <RechargeFormCard
          topupInfo={{
            enable_online_topup: true,
            enable_stripe_topup: false,
            pay_methods: [],
            min_topup: 1,
            stripe_min_topup: 1,
            amount_options: [100, 20],
            discount: {},
          }}
          presetAmounts={[{ value: 100, discount: 0.8 }, { value: 20 }]}
          selectedPreset={null}
          topupAmount={1}
          paymentAmount={priceRatio}
          priceRatio={priceRatio}
          calculating={false}
          paymentLoading={null}
          redemptionCode=''
          redeeming={false}
          onSelectPreset={vi.fn()}
          onTopupAmountChange={vi.fn()}
          onPaymentMethodSelect={vi.fn()}
          onRedemptionCodeChange={vi.fn()}
          onRedeem={vi.fn()}
        />
      </I18nextProvider>
    )
    expect(screen.getByRole('button', { name: /^100 / })).toHaveTextContent(
      `优惠 20%支付 ${paid} • 节省 ${saved}`
    )
    expect(screen.getByRole('button', { name: /^20 / })).toHaveTextContent(
      `支付 ${full}`
    )
    expect(screen.getByPlaceholderText('最低 1')).toBeVisible()
    await act(() => i18n.changeLanguage('en'))
    expect(screen.getByRole('button', { name: /^100 / })).toHaveTextContent(
      `20% OFFPay ${paid} • Save ${saved}`
    )
    expect(screen.getByRole('button', { name: /^20 / })).toHaveTextContent(
      `Pay ${full}`
    )
    expect(screen.getByPlaceholderText('Minimum 1')).toBeVisible()
  }
)
