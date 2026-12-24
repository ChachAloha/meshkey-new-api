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
import type { SubscriptionPlan } from '../types'

export interface SubscriptionGateways {
  enableStripe?: boolean
  enableCreem?: boolean
  enableWaffoPancake?: boolean
  enableOnlineTopUp?: boolean
  epayMethods?: { type: string; name?: string }[]
}

export function subscriptionPaymentMethods(
  plan: SubscriptionPlan,
  gateways: SubscriptionGateways
) {
  const hasStripe =
    gateways.enableStripe === true && !!plan.stripe_price_id?.trim()
  const hasCreem =
    gateways.enableCreem === true && !!plan.creem_product_id?.trim()
  const hasWaffoPancake =
    gateways.enableWaffoPancake === true &&
    !!plan.waffo_pancake_product_id?.trim()
  const hasEpay =
    gateways.enableOnlineTopUp === true && !!gateways.epayMethods?.length
  return {
    hasStripe,
    hasCreem,
    hasWaffoPancake,
    hasEpay,
    hasAnyPayment: hasStripe || hasCreem || hasWaffoPancake || hasEpay,
  }
}
