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
import { useQuery } from '@tanstack/react-query'
import { Layers } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ErrorState } from '@/components/error-state'
import { Button } from '@/components/ui/button'
import { TitledCard } from '@/components/ui/titled-card'
import { SubscriptionPurchaseDialog } from '@/features/subscriptions/components/dialogs/subscription-purchase-dialog'
import {
  creditValue,
  formatGenerationQuota,
} from '@/features/subscriptions/credit-amount'
import { formatDuration, formatResetPeriod } from '@/features/subscriptions/lib'
import { subscriptionPaymentMethods } from '@/features/subscriptions/lib/checkout'
import type { PlanRecord } from '@/features/subscriptions/types'
import { getCurrencyDisplay } from '@/lib/currency'
import { requireServerSuccess } from '@/lib/server-error-message'

import { getTopupInfo } from '../api'
import { getEpayMethods } from '../lib/payment'

export function CreditPlans(props: { owner: number; plans: PlanRecord[] }) {
  const { t } = useTranslation()
  const [selected, setSelected] = useState<number>()
  const payments = useQuery({
    queryKey: ['subscription-gateways', props.owner],
    queryFn: async () => {
      const result = requireServerSuccess(await getTopupInfo())
      const info = result.data
      if (!result.success || info?.payment_compliance_confirmed !== true) {
        return {}
      }
      return {
        enableStripe: info.enable_stripe_topup,
        enableCreem: info.enable_creem_topup,
        enableWaffoPancake: info.enable_waffo_pancake_topup,
        enableOnlineTopUp: info.enable_online_topup,
        epayMethods: getEpayMethods(info.pay_methods),
      }
    },
    retry: false,
  })
  const gateways = payments.isSuccess ? payments.data : {}
  const { config } = getCurrencyDisplay()
  const showBaseRate = props.plans.every(
    ({ plan }) =>
      plan.currency === 'USD' &&
      plan.total_amount > 0 &&
      plan.total_amount === Math.round(plan.price_amount * config.quotaPerUnit)
  )

  return (
    <TitledCard
      title={t('Subscription Plans')}
      icon={<Layers />}
      description={
        showBaseRate &&
        `$1 = ${t('{{value}} credits', { value: creditValue(1) })}`
      }
      disableHoverEffect
      contentClassName='grid gap-3 sm:grid-cols-2'
    >
      {props.plans.map((record) => {
        const { plan } = record
        const canBuy =
          plan.price_amount > 0 &&
          subscriptionPaymentMethods(plan, gateways).hasAnyPayment
        return (
          <section
            key={plan.id}
            className='flex min-w-0 flex-col gap-3 rounded-xl border p-4 wrap-anywhere'
          >
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <h3 className='font-medium'>{plan.title}</h3>
              <span className='font-medium tabular-nums'>
                ${plan.price_amount.toFixed(2)}
              </span>
            </div>
            <p className='text-primary text-2xl font-semibold tracking-tight tabular-nums'>
              {plan.total_amount > 0
                ? formatGenerationQuota(plan.total_amount)
                : t('Unlimited')}
            </p>
            <p className='text-muted-foreground flex-1 text-sm'>
              {formatDuration(plan, t)} · {formatResetPeriod(plan, t)}
              {plan.subtitle && (
                <span className='mt-1 block'>{plan.subtitle}</span>
              )}
            </p>
            {canBuy && (
              <Button variant='outline' onClick={() => setSelected(plan.id)}>
                {t('Subscribe Now')}
              </Button>
            )}
            {canBuy && selected === plan.id && (
              <SubscriptionPurchaseDialog
                {...gateways}
                creditOnly
                plan={record}
                open
                onOpenChange={(open) => {
                  if (!open) setSelected(undefined)
                }}
              />
            )}
          </section>
        )
      })}
      {payments.isError && (
        <ErrorState
          className='min-h-20 sm:col-span-2'
          onRetry={() => void payments.refetch()}
        />
      )}
    </TitledCard>
  )
}
