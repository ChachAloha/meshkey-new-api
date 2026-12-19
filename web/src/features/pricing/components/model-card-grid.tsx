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
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { memo, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { mediaInfo, type MediaInfo } from '@/features/canvas/media'
import { getPerfMetricsSummary } from '@/features/performance-metrics/api'
import { requireServerSuccess } from '@/lib/server-error-message'

import { DEFAULT_PRICING_PAGE_SIZE, DEFAULT_TOKEN_UNIT } from '../constants'
import { getDisplayGroupRatio } from '../lib/model-helpers'
import type { PricingModel, TokenUnit } from '../types'
import { MediaCard } from './media-card'
import { ModelCard } from './model-card'
import type { ModelPerfBadgeData } from './model-perf-badge'

type Series = {
  info?: MediaInfo
  models: PricingModel[]
  ratio: number
}

// Group the filtered catalog, never the full manifest. Group prices must
// share a multiplier, and a hidden variant must not affect the displayed rate.
function modelSeries(models: PricingModel[], group?: string) {
  const series = new Map<string, Series>()
  for (const model of models) {
    const info = mediaInfo(model.model_name)
    const ratio = getDisplayGroupRatio(model, group)
    const key = info ? JSON.stringify([info.family, ratio]) : model.model_name
    const existing = series.get(key)
    if (existing) existing.models.push(model)
    else series.set(key, { info, models: [model], ratio })
  }
  return [...series.values()]
}

export interface ModelCardGridProps {
  models: PricingModel[]
  onModelClick: (
    modelName: string,
    operation?: string,
    action?: 'trial'
  ) => void
  search?: string
  canvasVisible?: boolean
  priceRate?: number
  usdExchangeRate?: number
  tokenUnit?: TokenUnit
  showRechargePrice?: boolean
  selectedGroup?: string
}

export const ModelCardGrid = memo(function ModelCardGrid(
  props: ModelCardGridProps
) {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const pageSize = DEFAULT_PRICING_PAGE_SIZE
  const tokenUnit = props.tokenUnit ?? DEFAULT_TOKEN_UNIT
  const series = useMemo(
    () => modelSeries(props.models, props.selectedGroup),
    [props.models, props.selectedGroup]
  )
  const totalPages = Math.max(1, Math.ceil(series.length / pageSize))
  const currentPage = Math.min(page, totalPages)

  const pagedModels = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return series.slice(start, start + pageSize)
  }, [currentPage, pageSize, series])
  const recentModels = pagedModels.flatMap(({ info, models }) =>
    info ? [] : [models[0].model_name]
  )
  const perfQuery = useQuery({
    queryKey: ['perf-metrics-summary', 24, recentModels],
    queryFn: async () =>
      requireServerSuccess(await getPerfMetricsSummary(24, recentModels)),
    enabled: recentModels.length > 0,
    staleTime: 60 * 1000,
    retry: false,
  })

  const perfMap = useMemo(() => {
    const map = new Map<string, ModelPerfBadgeData>()
    for (const model of perfQuery.data?.data?.models ?? []) {
      map.set(model.model_name, {
        ...model,
        window_start: perfQuery.data?.data.window_start,
        window_end: perfQuery.data?.data.window_end,
      })
    }
    for (const [name, series] of Object.entries(
      perfQuery.data?.data?.recent_success_series ?? {}
    )) {
      map.set(name, {
        avg_latency_ms: Number.NaN,
        avg_tps: Number.NaN,
        success_rate: Number.NaN,
        ...map.get(name),
        recent_success_series: series,
      })
    }
    return map
  }, [perfQuery.data])

  if (props.models.length === 0) {
    return null
  }

  return (
    <div className='flex flex-col gap-4 sm:gap-5'>
      {/* Reserve the full height of every row above pagination on mobile WebKit. */}
      <div
        className={
          recentModels.length === 0
            ? 'grid shrink-0 basis-[max-content] auto-rows-max grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
            : 'grid shrink-0 basis-[max-content] auto-rows-max grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3'
        }
      >
        {pagedModels.map(({ info, models, ratio }) => {
          const model = models[0]
          if (info) {
            return (
              <MediaCard
                key={model.model_name}
                info={info}
                models={models}
                ratio={ratio}
                search={props.search}
                canvasVisible={props.canvasVisible}
                onClick={props.onModelClick}
              />
            )
          }
          return (
            <ModelCard
              key={model.id ?? model.model_name}
              model={model}
              tokenUnit={tokenUnit}
              priceRate={props.priceRate}
              usdExchangeRate={props.usdExchangeRate}
              showRechargePrice={props.showRechargePrice}
              selectedGroup={props.selectedGroup}
              perf={perfMap.get(model.model_name || '')}
              onClick={props.onModelClick}
            />
          )
        })}
      </div>

      {totalPages > 1 && (
        <div className='text-muted-foreground flex flex-col items-center justify-between gap-3 border-t px-4 py-3 text-sm sm:flex-row'>
          <p className='text-muted-foreground'>
            {t('Page {{current}} of {{total}}', {
              current: currentPage,
              total: totalPages,
            })}
          </p>
          <div className='flex items-center gap-2'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={currentPage <= 1}
              className='gap-1.5'
            >
              <ChevronLeft className='size-4' />
              {t('Previous page')}
            </Button>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={currentPage >= totalPages}
              className='gap-1.5'
            >
              {t('Next page')}
              <ChevronRight className='size-4' />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
})
