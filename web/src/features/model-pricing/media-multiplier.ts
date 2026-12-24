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
import type { PricingModel } from '@/features/pricing/types'

import type { ModelPricingConfig } from './api'
import { mediaPolicy } from './media-policy'

export type MediaPricing = Pick<
  PricingModel,
  'model_name' | 'billing_mode' | 'billing_expr' | 'billing_plugin_variants'
>

const seedance = new RegExp(mediaPolicy.seedancePattern, 'i')
const flatCost = new RegExp(`^${mediaPolicy.pricePattern}$`)

// Defaults are for the admin preset only. Live rates require a saved rule.
export function defaultMediaMultiplier(model: string) {
  return seedance.test(model)
    ? mediaPolicy.seedanceMultiplier
    : mediaPolicy.standardMultiplier
}

export function mediaPriceExpression(model: string) {
  return mediaPolicy.priceTemplate.replace(
    '{multiplier}',
    String(defaultMediaMultiplier(model))
  )
}

export function parseMediaMultiplier(expression?: string) {
  if (typeof expression !== 'string') return
  const raw = flatCost.exec(expression.trim())?.[1]
  if (!raw) return
  const [integer, fraction = ''] = raw.split('.')
  if (fraction.length > mediaPolicy.maxDecimalPlaces) return
  // Check the decimal boundary before rounding the display value to a JS number.
  const whole = Number(integer)
  if (
    whole > mediaPolicy.maxMultiplier ||
    (whole === mediaPolicy.maxMultiplier && /[1-9]/.test(fraction))
  ) {
    return
  }
  const value = Number(raw)
  return value > 0 ? value : undefined
}

export function mediaMultiplier(model: MediaPricing) {
  const variants = model.billing_plugin_variants
  if (variants !== undefined && !Array.isArray(variants)) return
  const rule = variants?.length
    ? (variants.find((item) => item?.plugin_key === mediaPolicy.pluginKey) ??
      variants.find((item) => item?.plugin_key === mediaPolicy.publicPluginKey))
    : model
  if (rule?.billing_mode === 'tiered_expr') {
    return parseMediaMultiplier(rule.billing_expr)
  }
}

// Stage only existing 1× APIPod prices. A shared model's other providers,
// unrelated billing rules and independently adjusted prices stay intact.
export function mediaPricingPreset(snapshot: ModelPricingConfig) {
  const base: Record<string, string> = JSON.parse(
    snapshot.options['billing_setting.billing_expr'] || '{}'
  )
  const overrides: Record<string, string> = JSON.parse(
    snapshot.options['billing_setting.plugin_billing_expr'] || '{}'
  )
  let count = 0
  for (const entry of snapshot.entries) {
    const provider = entry.plugin_variants?.find(
      (item) => item.plugin_key === mediaPolicy.pluginKey && !item.stale
    )
    if (
      provider?.usage_schema?.cost_usd?.unit !== 'credit' ||
      parseMediaMultiplier(provider.effective ?? '') !== 1
    ) {
      continue
    }
    const name = entry.model_name
    const expression = mediaPriceExpression(name)
    if (provider.configured || (entry.plugin_variants?.length ?? 0) > 1) {
      overrides[`${mediaPolicy.pluginKey}::${name}`] = expression
    } else {
      base[name] = expression
    }
    count++
  }
  if (!count) return undefined
  return {
    BillingExpr: JSON.stringify(base, null, 2),
    PluginBillingExpr: JSON.stringify(overrides, null, 2),
  }
}
