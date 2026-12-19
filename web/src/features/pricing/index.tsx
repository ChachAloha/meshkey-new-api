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
import { useNavigate } from '@tanstack/react-router'
import { Image, LayoutGrid, Scan, Video } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { PublicLayout } from '@/components/layout'
import { Footer } from '@/components/layout/components/footer'
import { PageTransition } from '@/components/page-transition'
import { Button } from '@/components/ui/button'
import { mediaInfo } from '@/features/canvas/media'
import { saveCanvasDraft } from '@/features/studio/canvas-draft'
import { useIsSidebarModuleVisible } from '@/hooks/use-sidebar-config'

import {
  LoadingSkeleton,
  EmptyState,
  SearchBar,
  PricingTable,
  PricingSidebar,
  PricingToolbar,
  ModelCardGrid,
  ModelDetailsDrawer,
} from './components'
import { FILTER_ALL, VIEW_MODES } from './constants'
import { useFilters } from './hooks/use-filters'
import { usePublicPricingData } from './hooks/use-pricing-data'
import { coverDraft } from './lib/cover-draft'

export function Pricing() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const canvasVisible = useIsSidebarModuleVisible('/playground')
  const [selectedModelName, setSelectedModelName] = useState<string | null>(
    null
  )

  const {
    models,
    vendors,
    groupRatio,
    usableGroup,
    endpointMap,
    autoGroups,
    modelOrder,
    isLoading,
    priceRate,
    usdExchangeRate,
  } = usePublicPricingData()

  const {
    searchInput,
    sortBy,
    vendorFilter,
    tagFilter,
    tokenUnit,
    viewMode,
    showRechargePrice,
    setSearchInput,
    setSortBy,
    setVendorFilter,
    setTagFilter,
    setTokenUnit,
    setViewMode,
    setShowRechargePrice,
    filteredModels,
    hasActiveFilters,
    activeFilterCount,
    availableTags,
    clearFilters,
    clearSearch,
  } = useFilters(models || [], modelOrder)

  const mediaOnly =
    models.length > 0 && models.every((m) => mediaInfo(m.model_name))
  const handleModelClick = useCallback(
    (modelName: string, operation?: string, action?: 'trial') => {
      const media = mediaInfo(modelName)
      if (!media || !canvasVisible) {
        setSelectedModelName(modelName)
        return
      }
      const kind =
        (operation ?? tagFilter) === '超分辨率' ? 'upscale' : media.kind
      saveCanvasDraft(
        coverDraft(
          modelName,
          kind,
          i18n.resolvedLanguage || i18n.language,
          action
        )
      )
      void navigate({ to: '/playground' })
    },
    [canvasVisible, navigate, tagFilter, i18n]
  )

  const selectedModel = useMemo(
    () =>
      selectedModelName
        ? (models || []).find(
            (model) => model.model_name === selectedModelName
          ) || null
        : null,
    [models, selectedModelName]
  )

  const handleClearAll = useCallback(() => {
    clearFilters()
    clearSearch()
  }, [clearFilters, clearSearch])

  const categories = [
    { value: FILTER_ALL, label: t('All'), icon: LayoutGrid },
    { value: '图像', label: t('Image generation'), icon: Image },
    { value: '视频', label: t('Video generation'), icon: Video },
    { value: '超分辨率', label: t('Upscaling'), icon: Scan },
  ]

  const renderPricingContent = () => {
    if (filteredModels.length === 0) {
      return (
        <EmptyState
          searchQuery={searchInput}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={handleClearAll}
        />
      )
    }

    if (viewMode === VIEW_MODES.CARD) {
      return (
        <ModelCardGrid
          key={JSON.stringify([searchInput, tagFilter, vendorFilter, sortBy])}
          models={filteredModels}
          search={searchInput}
          canvasVisible={canvasVisible}
          onModelClick={handleModelClick}
          priceRate={priceRate}
          usdExchangeRate={usdExchangeRate}
          tokenUnit={tokenUnit}
          showRechargePrice={showRechargePrice}
        />
      )
    }

    return (
      <PricingTable
        models={filteredModels}
        priceRate={priceRate}
        usdExchangeRate={usdExchangeRate}
        tokenUnit={tokenUnit}
        showRechargePrice={showRechargePrice}
        onModelClick={handleModelClick}
      />
    )
  }

  return (
    <PublicLayout showMainContainer={false}>
      <PageTransition>
        <header className='relative isolate overflow-hidden'>
          <img
            className='absolute inset-0 -z-20 size-full object-cover object-[68%_54%] opacity-70 sm:object-center'
            alt=''
            src='/mk/v1/drive.webp'
          />
          <div
            aria-hidden
            className='from-background via-background/30 absolute inset-0 -z-10 bg-linear-to-t to-transparent'
          />
          <div
            aria-hidden
            className='from-background via-background/70 absolute inset-0 -z-10 bg-linear-to-r to-transparent md:via-35% md:to-75%'
          />
          <div className='mk-wrap relative pt-24 pb-6 md:pt-30 md:pb-8'>
            <div className='flex flex-wrap items-center gap-x-4 gap-y-1'>
              <h1 className='text-[clamp(2rem,3.35vw,3.5rem)] leading-tight font-bold tracking-tight'>
                {t('Model Square')}
              </h1>
              {!isLoading && (
                <span className='text-muted-foreground mt-1 inline-flex items-center gap-2 text-sm'>
                  <span className='bg-primary size-1.5 rounded-full' />
                  {t('{{count}} available models', {
                    count: models?.length || 0,
                  })}
                </span>
              )}
            </div>
            <SearchBar
              value={searchInput}
              onChange={setSearchInput}
              onClear={clearSearch}
              placeholder={t('Search models...')}
              className='my-5 max-w-xl sm:my-6'
            />
            <div
              className='flex flex-wrap items-center gap-1 sm:gap-2'
              role='group'
              aria-label={t('Model Tags')}
            >
              {categories.map(({ value, label, icon: Icon }) => (
                <Button
                  key={value}
                  type='button'
                  variant='ghost'
                  aria-pressed={tagFilter === value}
                  onClick={() => setTagFilter(value)}
                  className='text-muted-foreground aria-pressed:bg-secondary aria-pressed:text-foreground aria-pressed:border-border aria-pressed:[&_svg]:text-primary h-9 gap-1.5 rounded-full px-2 text-xs sm:h-10 sm:gap-2 sm:px-4 sm:text-sm'
                >
                  <Icon
                    className='hidden size-4 min-[410px]:block'
                    aria-hidden
                  />
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </header>

        <div className='mk-wrap pb-14'>
          {isLoading ? (
            <LoadingSkeleton viewMode={viewMode} />
          ) : (
            <div
              className={
                mediaOnly
                  ? 'min-w-0'
                  : 'grid gap-5 xl:grid-cols-[262px_minmax(0,1fr)]'
              }
            >
              {!mediaOnly && (
                <PricingSidebar
                  vendorFilter={vendorFilter}
                  tagFilter={tagFilter}
                  onVendorChange={setVendorFilter}
                  onTagChange={setTagFilter}
                  vendors={vendors || []}
                  tags={availableTags}
                  models={models || []}
                  hasActiveFilters={hasActiveFilters}
                  onClearFilters={clearFilters}
                  className='hover-scrollbar sticky top-24 hidden max-h-[calc(100dvh-7rem)] self-start overflow-y-auto xl:block'
                />
              )}

              <main className='min-w-0 space-y-4'>
                <PricingToolbar
                  mediaOnly={mediaOnly}
                  filteredCount={filteredModels.length}
                  totalCount={models?.length}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  tokenUnit={tokenUnit}
                  onTokenUnitChange={setTokenUnit}
                  showRechargePrice={showRechargePrice}
                  onRechargePriceChange={setShowRechargePrice}
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  vendorFilter={vendorFilter}
                  tagFilter={tagFilter}
                  onVendorChange={setVendorFilter}
                  onTagChange={setTagFilter}
                  vendors={vendors || []}
                  tags={availableTags}
                  models={models || []}
                  hasActiveFilters={hasActiveFilters}
                  activeFilterCount={activeFilterCount}
                  onClearFilters={clearFilters}
                />

                {renderPricingContent()}
              </main>
            </div>
          )}

          {selectedModel && (
            <ModelDetailsDrawer
              open={Boolean(selectedModel)}
              onOpenChange={(open) => {
                if (!open) setSelectedModelName(null)
              }}
              model={selectedModel}
              groupRatio={groupRatio || {}}
              usableGroup={usableGroup || {}}
              endpointMap={
                (endpointMap as Record<
                  string,
                  { path?: string; method?: string }
                >) || {}
              }
              autoGroups={autoGroups || []}
              priceRate={priceRate ?? 1}
              usdExchangeRate={usdExchangeRate ?? 1}
              tokenUnit={tokenUnit}
              showRechargePrice={showRechargePrice}
            />
          )}
        </div>
      </PageTransition>
      <Footer className='mk-footer' />
    </PublicLayout>
  )
}
