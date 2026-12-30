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
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useStatus } from '@/hooks/use-status'
import { useAuthStore } from '@/stores/auth-store'
import { useSystemConfigStore } from '@/stores/system-config-store'

import { pricingQuery } from '../api'
import type { PricingModel } from '../types'

export function usePricingData(enabled = true, preview?: 'spicy') {
  const { status } = useStatus()
  const user = useAuthStore((state) => state.auth.user)

  const { data, isLoading, isSuccess, error, refetch } = useQuery({
    ...pricingQuery({ owner: user?.id, group: user?.group, preview }),
    enabled,
  })

  // Ensure rates never reach zero to prevent division errors
  const priceRate = useMemo(
    () => Math.max((status?.price as number) ?? 1, 0.001),
    [status?.price]
  )
  const usdExchangeRate = useMemo(
    () => Math.max((status?.usd_exchange_rate as number) ?? priceRate, 0.001),
    [status?.usd_exchange_rate, priceRate]
  )

  const models = useMemo<PricingModel[]>(() => {
    if (!Array.isArray(data?.data)) return []

    const vendorMap = new Map(data.vendors?.map((v) => [v.id, v]))

    return data.data.map((model) => {
      const vendor = model.vendor_id
        ? vendorMap.get(model.vendor_id)
        : undefined
      return {
        ...model,
        key: model.model_name,
        vendor_name: vendor?.name,
        vendor_icon: vendor?.icon,
        vendor_description: vendor?.description,
        group_ratio: data.group_ratio,
      }
    })
  }, [data])

  return {
    models,
    vendors: data?.vendors ?? [],
    groupRatio: data?.group_ratio ?? {},
    usableGroup: data?.usable_group ?? {},
    endpointMap: data?.supported_endpoint ?? {},
    autoGroups: data?.auto_groups ?? [],
    modelOrder: data?.model_order,
    isLoading,
    isSuccess,
    error,
    refetch,
    priceRate,
    usdExchangeRate,
  }
}

// The media catalog supplies literal USD labels. Keep the billing facts and
// expressions in their original units and let the price formatter convert once.
function withUsageLabels<
  T extends Pick<
    PricingModel,
    'billing_usage_schema' | 'billing_usage_examples'
  >,
>(model: T, description: string, exampleLabel: string): T {
  const field = model.billing_usage_schema?.cost_usd
  if (field?.unit !== 'credit') return model
  return {
    ...model,
    billing_usage_schema: {
      ...model.billing_usage_schema,
      cost_usd: { ...field, description },
    },
    billing_usage_examples: model.billing_usage_examples?.map((example) =>
      example.label === '1 USD' && example.facts.cost_usd === 1
        ? { ...example, label: exampleLabel }
        : example
    ),
  }
}

export function usePublicPricingData(enabled = true, preview?: 'spicy') {
  const pricing = usePricingData(enabled, preview)
  const { t } = useTranslation()
  const custom = useSystemConfigStore(
    (state) => state.config.currency.quotaDisplayType === 'CUSTOM'
  )
  const models = useMemo(() => {
    if (!custom) return pricing.models
    const description = t('Usage-based billing')
    const exampleLabel = `1 ${t('credit')}`
    return pricing.models.map((model) => ({
      ...withUsageLabels(model, description, exampleLabel),
      billing_plugin_variants: model.billing_plugin_variants?.map((variant) =>
        withUsageLabels(variant, description, exampleLabel)
      ),
    }))
  }, [custom, pricing.models, t])
  return { ...pricing, models }
}
