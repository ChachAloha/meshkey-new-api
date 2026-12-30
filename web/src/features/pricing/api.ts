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

import { api } from '@/lib/api'
import { requireServerSuccess } from '@/lib/server-error-message'

import type { PricingData } from './types'

async function getPricing(preview?: 'spicy'): Promise<PricingData> {
  // Only React Query's key includes the group. The HTTP client otherwise
  // merges requests for the same session even across a group change.
  const res = await api.get('/api/pricing', {
    disableDuplicate: true,
    params: preview ? { preview } : undefined,
  })
  return requireServerSuccess(res.data)
}

export function pricingQuery({
  owner,
  group,
  preview,
  silent = false,
}: {
  owner?: number
  group?: string
  preview?: 'spicy'
  silent?: boolean
}) {
  // Never supply preview prices to Model Square or Canvas.
  const queryKey = owner ? ['pricing', owner, group] : ['pricing']
  return queryOptions({
    queryKey: preview ? [...queryKey, 'preview', preview] : queryKey,
    queryFn: () => getPricing(preview),
    staleTime: 60_000,
    ...(silent && { retry: false, meta: { errorToast: false } }),
  })
}
