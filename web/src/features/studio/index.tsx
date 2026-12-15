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
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  CodeXml,
  Image,
  LayoutGrid,
  Scan,
  Sparkles,
  SquarePen,
  Video,
} from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Dialog } from '@/components/dialog'
import { Footer } from '@/components/layout/components/footer'
import { PageTransition } from '@/components/page-transition'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useIsSidebarModuleVisible } from '@/hooks/use-sidebar-config'

import { CanvasButton } from './canvas-button'
import { saveCanvasDraft } from './canvas-draft'
import { StudioGuide } from './guide'
import { studioContent, type Work, type Kind } from './media'

import './home.css'

const models = [
  { id: 'gpt-image-2', title: 'GPT Image 2', cover: 'silk', kind: 'image' },
  { id: 'veo3-1-fast', title: 'Veo 3.1 Fast', cover: 'moon', kind: 'video' },
  {
    id: 'seedance-2.0-t2v',
    title: 'Seedance 2.0',
    cover: 'mustang',
    kind: 'video',
  },
  {
    id: 'nano-banana-3',
    title: 'Nano Banana 3',
    cover: 'android',
    kind: 'upscale',
  },
] as const
const icons = { image: Image, video: Video, upscale: Scan }
const filters = ['all', 'image', 'video', 'upscale'] as const
const mediaPath = (id: string) => `/mk/v1/${id}.webp`

function Hero(props: { slides: Work[]; onSelect: (work: Work) => void }) {
  const { t, i18n } = useTranslation()
  const canvasVisible = useIsSidebarModuleVisible('/playground')
  const [index, setIndex] = useState(0)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const move = (delta: number) =>
    setIndex((i) => (i + delta + props.slides.length) % props.slides.length)
  const wideText = !i18n.language.startsWith('zh')
  return (
    <section
      className='mk-hero'
      aria-labelledby='mk-headline'
      onTouchStart={(event) => {
        const point = event.touches[0]
        touch.current =
          event.touches.length === 1
            ? { x: point.clientX, y: point.clientY }
            : null
      }}
      onTouchEnd={(event) => {
        if (!touch.current) return
        const dx = event.changedTouches[0].clientX - touch.current.x
        const dy = event.changedTouches[0].clientY - touch.current.y
        if (Math.abs(dx) > 54 && Math.abs(dx) > 2 * Math.abs(dy)) {
          move(dx < 0 ? 1 : -1)
        }
        touch.current = null
      }}
    >
      <div className='mk-art' aria-hidden>
        {props.slides.map((item, i) => (
          <picture key={item.id} data-visible={i === index}>
            <source
              media='(max-width: 680px)'
              srcSet={mediaPath(`${item.id}-sm`)}
            />
            <img
              src={mediaPath(item.id)}
              alt=''
              fetchPriority={i === 0 ? 'high' : 'low'}
              width={1962}
              height={801}
            />
          </picture>
        ))}
      </div>
      <div className='mk-wrap mk-stage'>
        <div className='mk-copy' data-wide={wideText}>
          <div className='mk-kicker'>
            <Sparkles size={20} aria-hidden />
            {t('AI creative platform')}
          </div>
          <h1 id='mk-headline'>
            {t('Imagine it.')}
            <em>{t('Frame it.')}</em>
          </h1>
          <p>
            {canvasVisible
              ? t(
                  'Create images and videos on the canvas, or upscale your artwork.'
                )
              : t('One API for AI images, video and upscaling.')}
          </p>
          <div className='mk-actions'>
            <Button
              className='mk-main-btn'
              render={
                canvasVisible ? (
                  <Link to='/playground' preload={false} />
                ) : undefined
              }
              onClick={() => {
                if (canvasVisible) saveCanvasDraft()
                else props.onSelect(props.slides[index])
              }}
            >
              {t('Start creating')}
              <ArrowRight />
            </Button>
            <Button
              variant='outline'
              className='mk-glass-btn'
              render={<Link to='/pricing' />}
            >
              <LayoutGrid />
              {t('Explore models')}
            </Button>
          </div>
        </div>
        <div className='mk-reel'>
          <div className='mk-index'>
            <span aria-live='polite'>0{index + 1}</span>
            {props.slides.map((item, i) => (
              <Button
                key={item.id}
                variant='ghost'
                className='mk-tick'
                aria-label={item.title}
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
              />
            ))}
            <span>0{props.slides.length}</span>
          </div>
          <div className='mk-arrows'>
            <Button
              className='mk-peek'
              variant='outline'
              onClick={() => props.onSelect(props.slides[index])}
            >
              <SquarePen />
              {t('View prompt')}
            </Button>
            <Button
              size='icon'
              variant='outline'
              aria-label={t('Previous artwork')}
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              size='icon'
              variant='outline'
              aria-label={t('Next artwork')}
              onClick={() => move(1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

function MediaTools() {
  const { t } = useTranslation()
  const tools = [
    {
      title: t('Image creation'),
      summary: t('Create or edit images'),
      tag: '图像',
      icon: Image,
    },
    {
      title: t('Video creation'),
      summary: t('Turn text or images into film'),
      tag: '视频',
      icon: Video,
    },
    {
      title: t('Super resolution'),
      summary: t('Bring back fine details'),
      tag: '超分辨率',
      icon: Scan,
    },
  ]
  return (
    <nav className='mk-wrap mk-tools-row' aria-label={t('AI creation tools')}>
      {tools.map((tool) => (
        <Link key={tool.tag} to='/pricing' search={{ tag: tool.tag }}>
          <tool.icon aria-hidden className='mk-tool-icon' />
          <div>
            <strong>{tool.title}</strong>
            <small>{tool.summary}</small>
          </div>
          <ArrowUpRight aria-hidden className='mk-tool-link' />
        </Link>
      ))}
    </nav>
  )
}

function FeaturedModels() {
  const { t } = useTranslation()
  return (
    <section className='mk-wrap mk-featured'>
      <div className='mk-section-head'>
        <h2>{t('Featured models')}</h2>
        <Link to='/pricing'>
          {t('View all models')}
          <ArrowRight size={16} />
        </Link>
      </div>
      <div className='mk-models'>
        {models.map((model) => {
          const Icon = icons[model.kind]
          return (
            <Link
              key={model.id}
              className='mk-film'
              to='/pricing/$modelId'
              params={{ modelId: model.id }}
            >
              <img src={`/mk/v2/${model.cover}.webp`} alt='' />
              <span className='mk-medium'>
                <Icon size={15} aria-hidden />
                {model.kind === 'video' ? t('Video creation') : null}
                {model.kind === 'image' ? t('Image creation') : null}
                {model.kind === 'upscale' ? t('Super resolution') : null}
              </span>
              <strong>
                {model.title}
                <ArrowUpRight size={18} aria-hidden />
              </strong>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

function Gallery(props: { items: Work[]; onSelect: (work: Work) => void }) {
  const { t } = useTranslation()
  const [filter, select] = useState<Kind | 'all'>('all')
  const reduce = useReducedMotion()
  const labels = {
    all: t('All'),
    image: t('Image creation'),
    video: t('Video creation'),
    upscale: t('Super resolution'),
  }
  return (
    <section className='mk-wrap mk-gallery' id='gallery'>
      <div className='mk-section-head'>
        <h2>{t('Inspiration gallery')}</h2>
        <div
          className='mk-filters'
          role='group'
          aria-label={t('Image and video examples')}
        >
          {filters.map((kind) => {
            const Icon = kind === 'all' ? LayoutGrid : icons[kind]
            return (
              <Button
                key={kind}
                variant='ghost'
                aria-pressed={kind === filter}
                onClick={() => select(kind)}
              >
                <Icon aria-hidden />
                {labels[kind]}
              </Button>
            )
          })}
        </div>
      </div>
      <div className='mk-masonry' data-all={filter === 'all'}>
        <AnimatePresence initial={false} mode='popLayout'>
          {props.items
            .filter((item) => filter === 'all' || filter === item.kind)
            .map((item) => {
              const Icon = icons[item.kind]
              return (
                <motion.div
                  key={item.id}
                  layout={!reduce}
                  data-art={item.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.25 }}
                >
                  <Button
                    variant='ghost'
                    className='mk-film'
                    onClick={() => props.onSelect(item)}
                    aria-haspopup='dialog'
                  >
                    <img loading='lazy' alt='' src={mediaPath(item.id)} />
                    <span className='mk-medium' aria-label={labels[item.kind]}>
                      <Icon aria-hidden />
                    </span>
                    <strong>
                      {item.title}
                      <SquarePen aria-hidden />
                    </strong>
                  </Button>
                </motion.div>
              )
            })}
        </AnimatePresence>
      </div>
    </section>
  )
}

function PromptDialog(props: {
  item: Work
  onClose: () => void
  onUse: (work: Work) => void
}) {
  const { t } = useTranslation()
  const [prompt, setPrompt] = useState(props.item.prompt)
  const image = mediaPath(props.item.id)
  const upscale = props.item.kind === 'upscale'
  const model = models.find((m) => m.kind === props.item.kind) ?? models[0]
  const action = upscale ? t('Copy URL') : t('Copy prompt')
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) props.onClose()
      }}
      title={props.item.title}
      contentHeight='auto'
      contentClassName='mk-dialog sm:max-w-[760px]'
      initialFocus={false}
      footerClassName='sm:flex-wrap'
      footer={
        <>
          <CopyButton
            value={upscale ? new URL(image, location.origin).href : prompt}
            variant='outline'
            size='lg'
            aria-label={action}
          >
            {action}
          </CopyButton>
          <Button
            variant='outline'
            size='lg'
            disabled={!upscale && !prompt.trim()}
            onClick={() => props.onUse({ ...props.item, prompt })}
          >
            <CodeXml />
            {t('Use in API example')}
          </Button>
          <CanvasButton
            size='lg'
            disabled={!upscale && !prompt.trim()}
            draft={{
              model: model.id,
              kind: props.item.kind,
              ...(upscale
                ? { image: new URL(image, location.origin).href }
                : { prompt }),
            }}
          />
        </>
      }
    >
      <img className='mk-dialog-image' src={image} alt={props.item.title} />
      {upscale ? (
        <p className='text-muted-foreground my-4 text-sm'>{prompt}</p>
      ) : (
        <>
          <label htmlFor='mk-prompt'>{t('Example prompt')}</label>
          <Textarea
            id='mk-prompt'
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
          />
        </>
      )}
      <Link
        className='mk-recommend'
        to='/pricing/$modelId'
        params={{ modelId: model.id }}
      >
        {t('Try with {{model}}', { model: model.title })}{' '}
        <ArrowUpRight size={15} />
      </Link>
    </Dialog>
  )
}

export function Home() {
  const { t } = useTranslation()
  const { slides, gallery } = studioContent(t)
  const [selected, setSelected] = useState<Work | null>(null)
  const [example, setExample] = useState<{
    work: Work
    revision: number
  } | null>(null)
  const guide = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  useEffect(() => {
    if (!example) return
    const frame = requestAnimationFrame(() => {
      guide.current?.focus({ preventScroll: true })
      guide.current?.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth' })
    })
    return () => cancelAnimationFrame(frame)
  }, [example, reduce])
  return (
    <>
      <PageTransition className='mk-landing'>
        <main>
          <Hero slides={slides} onSelect={setSelected} />
          <MediaTools />
          <FeaturedModels />
          <Gallery items={gallery} onSelect={setSelected} />
          <section ref={guide} id='guide' tabIndex={-1} className='mk-wrap'>
            <StudioGuide
              key={example?.revision ?? 0}
              example={
                example
                  ? { ...example.work, imageUrl: mediaPath(example.work.id) }
                  : null
              }
            />
          </section>
        </main>
      </PageTransition>
      <Footer className='mk-footer' />
      {selected && (
        <PromptDialog
          item={selected}
          onClose={() => setSelected(null)}
          onUse={(work) => {
            setSelected(null)
            setExample((previous) => ({
              work,
              revision: (previous?.revision ?? 0) + 1,
            }))
          }}
        />
      )}
    </>
  )
}
