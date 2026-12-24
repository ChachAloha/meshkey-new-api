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
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Coins, History, ListTodo, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { SectionPageLayout } from '@/components/layout'
import { LoadingState } from '@/components/loading-state'
import { Button, buttonVariants } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { TitledCard } from '@/components/ui/titled-card'
import { CanvasButton } from '@/features/studio/canvas-button'
import { formatGenerationQuota } from '@/features/subscriptions/credit-amount'
import {
  publicCreditPlansQuery,
  subscriptionCreditsQuery,
} from '@/features/subscriptions/credits'
import type { UserSubscription } from '@/features/subscriptions/types'
import { useIsSidebarModuleVisible } from '@/hooks/use-sidebar-config'
import { useStatus } from '@/hooks/use-status'
import { formatTimestamp } from '@/lib/format'
import { getModuleAccessFromStatus } from '@/lib/nav-modules'
import { useAuthStore } from '@/stores/auth-store'
import { useSystemConfigStore } from '@/stores/system-config-store'

import { CreditPlans } from './components/credit-plans'

function Allowance({ plan }: { plan: UserSubscription }) {
  const { t } = useTranslation()
  const total = plan.amount_total
  const remaining = Math.max(0, total - plan.amount_used)
  const reset = plan.next_reset_time
  return (
    <section className='bg-card min-w-0 space-y-3 rounded-xl border p-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <h3 className='text-sm font-medium'>
          {t('Subscription')} #{plan.id}
        </h3>
        <span className='text-muted-foreground text-xs'>
          {t('Until')} {formatTimestamp(plan.end_time)}
        </span>
      </div>
      <div className='flex flex-wrap justify-between gap-2 text-sm tabular-nums'>
        <span>
          {t('Remaining')}{' '}
          <strong>
            {total > 0 ? formatGenerationQuota(remaining) : t('Unlimited')}
          </strong>
        </span>
        <span className='text-muted-foreground'>
          {t('Used')} {formatGenerationQuota(plan.amount_used)}
          {total > 0 && ` / ${formatGenerationQuota(total)}`}
        </span>
      </div>
      {total > 0 && (
        <Progress
          aria-label={t('Used')}
          value={Math.min(100, (plan.amount_used / total) * 100)}
        />
      )}
      {!!reset && reset < plan.end_time && (
        <p className='text-muted-foreground text-xs'>
          {t('Next reset')} {formatTimestamp(reset)}
        </p>
      )}
    </section>
  )
}

// Only published subscription plans may expose a checkout. No wallet top-ups.
export function Credits() {
  const { t } = useTranslation()
  const owner = useAuthStore((s) => s.auth.user?.id ?? 0)
  const client = useQueryClient()
  useSystemConfigStore((s) => s.config.currency)
  const quota = useQuery(subscriptionCreditsQuery(owner))
  const plans = useQuery(publicCreditPlansQuery(owner))
  const { status } = useStatus()
  const showModels = getModuleAccessFromStatus(status, 'pricing').enabled
  const canReadUsage = useIsSidebarModuleVisible('/usage-logs/common')
  const canReadTasks = useIsSidebarModuleVisible('/usage-logs/task')
  const result = quota.isSuccess ? quota.data : undefined
  const refresh = () => {
    void quota.refetch()
    void plans.refetch()
    void client.invalidateQueries({
      queryKey: ['subscription-gateways', owner],
    })
  }
  return (
    <SectionPageLayout>
      <SectionPageLayout.Title>{t('My credits')}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <Button
          variant='outline'
          size='sm'
          disabled={!owner || quota.isFetching || plans.isFetching}
          onClick={refresh}
        >
          <RefreshCw data-icon='inline-start' />
          {t('Refresh')}
        </Button>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className='mx-auto flex w-full max-w-5xl flex-col gap-4'>
          <TitledCard
            title={t('Available subscription credits')}
            icon={<Coins />}
            description={t(
              'Canvas and API requests use subscription quota only. Your wallet balance is never charged for generation.'
            )}
            disableHoverEffect
            contentClassName='space-y-4'
          >
            {quota.isPending && <LoadingState />}
            {quota.isError && <ErrorState onRetry={refresh} />}
            {result?.remaining === null && (
              <EmptyState
                className='min-h-48'
                icon={Coins}
                title={t('No active subscription')}
                description={
                  plans.isSuccess && plans.data.length
                    ? t(
                        'You can explore models and save drafts. Choose a plan or contact the administrator to start generating.'
                      )
                    : t(
                        'You can explore models and save drafts. Contact the administrator for generation access.'
                      )
                }
              />
            )}
            {result && result.remaining !== null && (
              <>
                <div
                  className='from-primary/10 rounded-xl bg-linear-to-r to-transparent p-4 sm:p-6'
                  aria-live='polite'
                >
                  <p className='text-muted-foreground text-sm'>
                    {t('Most credits left in one plan')}
                  </p>
                  <p className='my-2 text-3xl font-semibold tracking-tight wrap-anywhere tabular-nums'>
                    {result.unlimited
                      ? t('Unlimited')
                      : formatGenerationQuota(result.remaining)}
                  </p>
                  <p className='text-muted-foreground text-xs'>
                    {t(
                      'Each task must fit within a single subscription. Credits from different subscriptions cannot be combined.'
                    )}
                  </p>
                </div>
                {result.remaining === 0 && !result.unlimited && (
                  <p role='status' className='text-sm'>
                    {t(
                      'No credits remaining. Check the reset date or contact the administrator.'
                    )}
                  </p>
                )}
                <div className='grid gap-3 lg:grid-cols-2'>
                  {result.active.map((plan) => (
                    <Allowance key={plan.id} plan={plan} />
                  ))}
                </div>
              </>
            )}
            <div className='flex flex-wrap gap-2'>
              <CanvasButton />
              {showModels && (
                <Link
                  className={buttonVariants({ variant: 'outline' })}
                  to='/pricing'
                >
                  {t('Model Square')}
                </Link>
              )}
              {canReadUsage && (
                <Link
                  className={buttonVariants({ variant: 'outline' })}
                  to='/usage-logs/$section'
                  params={{ section: 'common' }}
                >
                  <History data-icon='inline-start' />
                  {t('Usage Logs')}
                </Link>
              )}
              {canReadTasks && (
                <Link
                  className={buttonVariants({ variant: 'outline' })}
                  to='/usage-logs/$section'
                  params={{ section: 'task' }}
                >
                  <ListTodo data-icon='inline-start' />
                  {t('Task Logs')}
                </Link>
              )}
            </div>
          </TitledCard>
          {plans.isLoading && <LoadingState className='min-h-20' />}
          {plans.isError && (
            <ErrorState
              title={t('Subscription Plans')}
              onRetry={() => void plans.refetch()}
            />
          )}
          {plans.isSuccess && plans.data.length > 0 && (
            <CreditPlans key={owner} owner={owner} plans={plans.data} />
          )}
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
