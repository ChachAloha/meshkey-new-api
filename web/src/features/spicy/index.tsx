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
import { Navigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { ErrorState } from '@/components/error-state'
import { LoadingState } from '@/components/loading-state'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { isSpicyGroup } from '@/features/model-pricing/media-policy'
import { ModelSquare } from '@/features/pricing'
import { usePublicPricingData } from '@/features/pricing/hooks/use-pricing-data'

import { selectCollection } from './api'
import { useSpicyAccess } from './use-spicy-access'

function SpicyFAQ() {
  const { t } = useTranslation()
  const questions = [
    [
      t('Who can use Spicy models?'),
      t(
        'An administrator must verify your age and region and enable access for your account. Buying a plan does not grant access.'
      ),
    ],
    [
      t('What can I create?'),
      t(
        'Only lawful uses are allowed. Content involving minors or people who have not consented is prohibited.'
      ),
    ],
    [
      t('How are credits charged?'),
      t(
        'You need an active subscription. Check the estimate in Canvas before confirming. The final charge depends on actual usage.'
      ),
    ],
  ]
  return (
    <section
      className='mt-12 grid gap-4 border-t pt-8 md:grid-cols-[1fr_3fr]'
      aria-labelledby='spicy-faq'
    >
      <h2 id='spicy-faq' className='text-2xl font-semibold tracking-tight'>
        {t('FAQ')}
      </h2>
      <Accordion>
        {questions.map(([question, answer]) => (
          <AccordionItem key={question}>
            <AccordionTrigger className='py-4 text-base'>
              {question}
            </AccordionTrigger>
            <AccordionContent className='text-muted-foreground leading-relaxed'>
              {answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  )
}

export function Spicy() {
  const { t } = useTranslation()
  const { access, group, preview, denied } = useSpicyAccess({ catalog: true })
  // Only the access check may fetch prices. Subscribe to that same account's
  // cached result so invalidation always verifies permission before reloading.
  const pricing = usePublicPricingData(false, preview)
  const catalogGroup = preview
    ? Object.keys(pricing.usableGroup).find(isSpicyGroup)
    : (group ?? undefined)
  const models = useMemo(
    () => (catalogGroup ? selectCollection(pricing.models, catalogGroup) : []),
    [catalogGroup, pricing.models]
  )

  if (denied) return <Navigate to='/' replace />
  if (access.isError) {
    return <ErrorState onRetry={() => void access.refetch()} />
  }
  if (!group || !pricing.isSuccess) return <LoadingState />

  return (
    <ModelSquare
      title={t('Spicy models')}
      cover='/mk/v2/ribbon.webp'
      badge={
        <span className='border-primary/40 bg-background/60 text-primary rounded-full border px-2.5 py-1 text-xs font-semibold'>
          18+
        </span>
      }
      description={t('Image and video models for adults in supported regions.')}
      pricing={{ ...pricing, models }}
      selectedGroup={catalogGroup}
      previewOnly={!!preview}
      limitCategories
    >
      <SpicyFAQ />
    </ModelSquare>
  )
}
