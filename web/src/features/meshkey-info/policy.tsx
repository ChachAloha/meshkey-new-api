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
import { Link } from '@tanstack/react-router'
import { ArrowRight, Globe, Mail } from 'lucide-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'

import { buttonVariants } from '@/components/ui/button'
import { formatNumber } from '@/lib/format'

import { documents, supportEmail, titles } from './content'

export function Policy(props: { page: keyof typeof documents }): ReactElement {
  const { t } = useTranslation('meshkey-info')
  const sections = documents[props.page]
  const privacy = props.page === 'privacy'
  return (
    <div className='mt-9 grid items-start gap-8 lg:grid-cols-[minmax(15rem,1fr)_minmax(0,3fr)] lg:gap-16'>
      <nav
        className='lg:sticky lg:top-[calc(var(--mk-head)+2rem)] lg:max-h-[calc(100dvh-var(--mk-head)-4rem)] lg:overflow-y-auto'
        aria-label={t('On this page')}
      >
        <p className='mb-3 text-sm font-semibold'>{t('On this page')}</p>
        <ol className='border-border grid grid-cols-2 border-l sm:grid-cols-3 lg:grid-cols-1'>
          {sections.map((section, index) => (
            <li key={section.title}>
              <Link
                to='.'
                hash={`part-${index + 1}`}
                className='text-muted-foreground hover:border-primary hover:text-primary -ml-px block border-l border-transparent px-3 py-2 text-sm'
              >
                {t(section.title)}
              </Link>
            </li>
          ))}
        </ol>
      </nav>
      <article className='max-w-3xl'>
        {sections.map((section, index) => (
          <section
            key={section.title}
            id={`part-${index + 1}`}
            className='border-border mb-7 scroll-mt-[calc(var(--mk-head)+1.5rem)] border-b pb-7'
          >
            <h2 className='mb-2 flex items-baseline gap-3 text-xl font-semibold tracking-tight'>
              <span className='text-primary font-mono text-sm' aria-hidden>
                {formatNumber(index + 1).padStart(2, '0')}
              </span>
              {t(section.title)}
            </h2>
            <p className='text-foreground/80 text-base leading-8'>
              {t(section.body)}
            </p>
            {index === sections.length - 1 && (
              <div className='mt-3 flex flex-wrap gap-x-6 gap-y-1'>
                <a
                  className='text-primary inline-flex items-center gap-2 py-2 font-medium underline-offset-4 hover:underline'
                  href={`mailto:${supportEmail}`}
                >
                  <Mail size={16} aria-hidden /> {supportEmail}
                </a>
                <a
                  className='text-primary inline-flex items-center gap-2 py-2 font-medium underline-offset-4 hover:underline'
                  href='https://meshkey.ai'
                >
                  <Globe size={16} aria-hidden /> meshkey.ai
                </a>
              </div>
            )}
          </section>
        ))}
        <div className='flex flex-wrap items-center gap-5'>
          <Link
            className={buttonVariants({
              variant: 'outline',
              className: 'h-11 px-5',
            })}
            to='/about/contact'
          >
            {t('Contact Us')} <ArrowRight aria-hidden />
          </Link>
          <Link
            to={privacy ? '/user-agreement' : '/privacy-policy'}
            className='text-primary py-2 text-sm font-medium underline-offset-4 hover:underline'
          >
            {t(privacy ? titles.terms : titles.privacy)}
          </Link>
        </div>
      </article>
    </div>
  )
}
