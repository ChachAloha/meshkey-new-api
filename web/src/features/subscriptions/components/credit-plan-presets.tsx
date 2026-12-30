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
import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import {
  SideDrawerSection,
  SideDrawerSectionHeader,
} from '@/components/drawer-layout'
import { Button } from '@/components/ui/button'
import { getCurrencyDisplay } from '@/lib/currency'
import { quotaUnitsToDollars } from '@/lib/format'

import { CREDITS_PER_USD, formatGenerationQuota } from '../credit-amount'
import { PLAN_FORM_DEFAULTS, type PlanFormValues } from '../lib'
import { useSubscriptions } from './subscriptions-provider'

export function CreditPlanPresets(props: { disabled: boolean }) {
  const { t } = useTranslation()
  const { plans, loadingPlans, complianceConfirmed } = useSubscriptions()
  const form = useFormContext<PlanFormValues>()
  const { config } = getCurrencyDisplay()
  const presets = [
    { title: t('Plan 1'), price: 39.99, credits: 40_000, sort: 20 },
    { title: t('Plan 2'), price: 99.99, credits: 110_000, sort: 10 },
  ]
  const disabled =
    props.disabled ||
    !complianceConfirmed ||
    loadingPlans ||
    !plans ||
    form.formState.isDirty
  return (
    <SideDrawerSection>
      <SideDrawerSectionHeader title={t('Preset templates')} />
      <div className='grid gap-2 sm:grid-cols-2'>
        {presets.map(({ title, price, credits, sort }) => {
          const total = Math.round(
            (credits / CREDITS_PER_USD) * config.quotaPerUnit
          )
          const existing = plans?.find(
            ({ plan }) =>
              plan.title === title ||
              (plan.price_amount === price &&
                plan.total_amount === total &&
                plan.duration_unit === 'month' &&
                plan.duration_value === 1 &&
                plan.quota_reset_period === 'never')
          )
          return (
            <Button
              key={price}
              type='button'
              variant='outline'
              className='h-auto min-w-0 flex-col items-start gap-1 p-3 text-left whitespace-normal tabular-nums'
              disabled={disabled || !!existing}
              onClick={() =>
                form.reset({
                  ...PLAN_FORM_DEFAULTS,
                  title,
                  subtitle: t('Credits expire one month after activation.'),
                  price_amount: price,
                  total_amount: quotaUnitsToDollars(total),
                  sort_order: sort,
                  allow_balance_pay: false,
                  allow_wallet_overflow: false,
                })
              }
            >
              <span>
                {title} · ${price.toFixed(2)}
              </span>
              <span className='text-muted-foreground text-xs'>
                {formatGenerationQuota(total)}
                {existing && ` · #${existing.plan.id}`}
              </span>
            </Button>
          )
        })}
      </div>
    </SideDrawerSection>
  )
}
