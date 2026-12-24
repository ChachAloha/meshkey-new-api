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
import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'

import { requireServerSuccess } from '@/lib/server-error-message'

import { getPublicPlans, getSelfSubscriptionFull } from './api'
import {
  subscriptionPlanSchema,
  userSubscriptionSchema,
  type UserSubscription,
} from './types'

const planList = z.array(z.object({ plan: subscriptionPlanSchema }))

export function publicCreditPlansQuery(owner: number) {
  return queryOptions({
    queryKey: ['credit-plans', owner],
    queryFn: async () =>
      planList
        .parse(requireServerSuccess(await getPublicPlans()).data)
        .filter(({ plan }) => plan.enabled),
    enabled: owner > 0,
    retry: false,
  })
}

const creditRecord = userSubscriptionSchema.extend({
  amount_total: z.number().int().nonnegative(),
  amount_used: z.number().int().nonnegative(),
})

export async function readSubscriptionQuota(owner: number) {
  const response = requireServerSuccess(await getSelfSubscriptionFull())
  const plans = response.data?.subscriptions
  if (!Array.isArray(plans)) throw new Error('Invalid subscription data')
  const now = Math.floor(Date.now() / 1000)
  const active: UserSubscription[] = []
  let refreshAt = Infinity
  let remaining: number | null = null
  let unlimited = false
  for (const record of plans) {
    const plan = creditRecord.parse(record.subscription)
    if (
      plan.user_id !== owner ||
      plan.status !== 'active' ||
      plan.end_time <= now
    ) {
      continue
    }
    if (plan.start_time > now) {
      refreshAt = Math.min(refreshAt, plan.start_time)
      continue
    }
    const reset = plan.next_reset_time ?? 0
    refreshAt = Math.min(
      refreshAt,
      plan.end_time,
      reset > now ? reset : Infinity
    )
    // The server applies due resets lazily at reservation. Use the same
    // effective amounts on every screen. A request cannot pool plans.
    if (reset > 0 && reset <= now) {
      plan.amount_used = 0
      plan.next_reset_time = 0
    }
    active.push(plan)
    if (plan.amount_total === 0) unlimited = true
    remaining = Math.max(remaining ?? 0, plan.amount_total - plan.amount_used)
  }
  return {
    active: active.sort((a, b) => a.end_time - b.end_time || a.id - b.id),
    remaining,
    unlimited,
    refreshAt: Number.isFinite(refreshAt) ? refreshAt : 0,
  }
}

export function subscriptionCreditsQuery(owner: number) {
  return queryOptions({
    queryKey: ['canvas', owner, 'account', 'subscription'],
    queryFn: () => readSubscriptionQuota(owner),
    enabled: owner > 0,
    retry: 1,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    refetchInterval: ({ state }) => {
      const at = state.data?.refreshAt
      if (!at || state.status === 'error') return false
      return Math.min(86400000, Math.max(1000, at * 1000 - Date.now()))
    },
  })
}
