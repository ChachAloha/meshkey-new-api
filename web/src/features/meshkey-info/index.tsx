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
import { ArrowRight, ArrowUpRight, CodeXml, Images, Layers } from 'lucide-react'
import { type ReactElement, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { PublicLayout } from '@/components/layout'
import {
  Footer,
  ProjectAttribution,
} from '@/components/layout/components/footer'
import { buttonVariants } from '@/components/ui/button'
import { useIsSidebarModuleVisible } from '@/hooks/use-sidebar-config'

import { Contact } from './contact'
import { titles } from './content'
import { Policy } from './policy'

type Page = keyof typeof titles
type PageProps = { page: Page }

const covers = {
  about: 'dunes',
  contact: 'coast',
  privacy: 'peaks',
  terms: 'wave',
}
const summaries = {
  about:
    'MeshKey brings image and video models together in one place. Create on the canvas, or use the API to bring the same tools into your product.',
  contact:
    'Email our support team for help with MeshKey, or get in touch to discuss a partnership.',
  privacy:
    'How MeshKey handles your account, creative materials and activity on the website, canvas and API.',
  terms:
    'These terms cover access to MeshKey, how credits are charged and your responsibilities when using the canvas or API.',
}

function About(): ReactElement {
  const { t } = useTranslation('meshkey-info')
  const canvasVisible = useIsSidebarModuleVisible('/playground')
  const features = [
    {
      icon: Images,
      title: t('Find a visual direction'),
      body: t(
        'See how a prompt shapes the framing, light and motion of a shot.'
      ),
      label: t('Inspiration gallery'),
      to: '/',
      hash: 'gallery',
    },
    {
      icon: Layers,
      title: t('Work on the canvas'),
      body: t(
        'Add a reference, adjust the settings and check the credit estimate before you generate.'
      ),
      label: canvasVisible ? t('Open canvas') : t('Explore models'),
      to: canvasVisible ? '/playground' : '/pricing',
      hash: '',
    },
    {
      icon: CodeXml,
      title: t('Build with the API'),
      body: t(
        'Use our examples to submit a task and retrieve the result with its ID.'
      ),
      label: t('API guide'),
      to: '/',
      hash: 'guide',
    },
  ] as const
  return (
    <div className='mt-8 grid gap-6 md:grid-cols-3 lg:gap-12'>
      {features.map((feature) => (
        <section
          key={feature.to + feature.hash}
          className='border-border flex min-w-0 flex-col items-start border-t pt-6'
        >
          <feature.icon className='text-primary mb-4 size-6' aria-hidden />
          <h2 className='text-xl font-semibold tracking-tight'>
            {feature.title}
          </h2>
          <p className='text-muted-foreground mt-2 mb-5 text-[0.97rem] leading-7'>
            {feature.body}
          </p>
          <Link
            className='text-primary mt-auto inline-flex items-center gap-2 py-2 text-sm font-semibold hover:underline'
            to={feature.to}
            hash={feature.hash}
            preload={false}
          >
            {feature.label} <ArrowUpRight size={16} aria-hidden />
          </Link>
        </section>
      ))}
    </div>
  )
}

export function MeshKeyInfoPage(props: PageProps): ReactElement {
  const { t, i18n } = useTranslation('meshkey-info')
  const [currentYear] = useState(() => new Date().getFullYear())
  const page = props.page
  const legal = page === 'privacy' || page === 'terms'
  return (
    <PublicLayout showMainContainer={false}>
      <main
        className='mk-wrap mk-content max-w-6xl'
        lang={i18n.language.startsWith('zh') ? 'zh-Hans' : 'en'}
      >
        <header className='relative isolate overflow-hidden rounded-3xl bg-zinc-950 px-6 py-9 text-white sm:px-10 sm:py-12 lg:px-14'>
          <img
            src={`/mk/v1/${covers[page]}.webp`}
            alt=''
            className='absolute inset-0 -z-20 size-full object-cover object-center'
          />
          <div
            aria-hidden
            className='absolute inset-0 -z-10 bg-linear-to-r from-black/95 via-black/75 to-black/45 lg:to-transparent'
          />
          <p className='flex items-center gap-2 text-sm font-semibold'>
            <img src='/mk/v1/icon.svg' alt='' className='size-5' /> MeshKey
          </p>
          <h1 className='my-4 text-4xl leading-tight font-bold tracking-tight text-balance sm:text-5xl'>
            {t(titles[page])}
          </h1>
          <p className='max-w-xl text-[0.97rem] leading-7 text-pretty text-white/90 sm:text-base'>
            {t(summaries[page])}
          </p>
          {legal && (
            <time
              dateTime='2026-12-30'
              className='mt-4 block text-sm text-white/80'
            >
              {t('Updated December 30, 2026')}
            </time>
          )}
          {page === 'about' && (
            <div className='mt-6 flex flex-wrap items-center gap-5'>
              <Link
                to='/pricing'
                className={buttonVariants({
                  className: 'h-11 gap-2 rounded-xl px-5',
                })}
              >
                {t('Explore models')}
                <ArrowRight aria-hidden />
              </Link>
              <Link
                to='/about/contact'
                className='inline-flex items-center gap-1 py-2 text-sm font-medium text-white underline-offset-4 hover:underline'
              >
                {t('Contact Us')} <ArrowUpRight size={16} aria-hidden />
              </Link>
            </div>
          )}
        </header>
        {page === 'about' && (
          <>
            <About />
            <div className='border-border text-muted-foreground mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-5 text-sm'>
              <div className='space-y-1'>
                <ProjectAttribution currentYear={currentYear} inline />
                <p lang='en'>
                  Frontend design and development by New API contributors.
                </p>
              </div>
              <a
                className='text-foreground underline underline-offset-4'
                href={`/studio-source.tar.gz?v=${import.meta.env.STUDIO_BUILD}`}
                download
              >
                {t('Source code', { ns: 'translation' })} · AGPLv3
              </a>
            </div>
          </>
        )}
        {page === 'contact' && <Contact />}
        {legal && <Policy page={page} />}
      </main>
      <Footer className='mk-footer' />
    </PublicLayout>
  )
}
