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
import {
  ArrowUpRight,
  Coins,
  ExternalLink,
  Image as ImageIcon,
  Video,
  X,
} from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Button, buttonVariants } from '@/components/ui/button'

import type { CanvasModel } from './catalog'
import { modelExamples } from './examples'
import { mediaInfo, mediaRate } from './media'

interface ModelDetailsProps {
  model: CanvasModel
  models: CanvasModel[]
  groupRatio?: number
  onPick: (model: CanvasModel) => void
  onPrompt: (prompt: string) => void
  onClose: () => void
}

function durationLabel(durations: number[]) {
  const sorted = [...durations].sort((a, b) => a - b)
  if (sorted.length > 3 && sorted.at(-1) === sorted[0] + sorted.length - 1) {
    return `${sorted[0]}–${sorted.at(-1)}s`
  }
  return sorted.map((value) => `${value}s`).join(' / ')
}

function ModelInputs({ model }: { model: CanvasModel }) {
  const { t } = useTranslation()
  const references: string[] = []
  if (model.image === 'required') references.push(t('Add a reference image.'))
  if (model.video === 'required') references.push(t('Add a reference video.'))
  if (model.referenceRequired && !references.length) {
    references.push(t('Add a reference image or video.'))
  }
  const inputs: string[] = []
  if (model.promptSupported) inputs.push(t('Creative prompt'))
  if (model.image !== 'none') inputs.push(t('Reference image'))
  if (model.video !== 'none') inputs.push(t('Reference video'))
  return (
    <div className='mc-specs'>
      {inputs.length > 0 && <span>{inputs.join(' · ')}</span>}
      {model.resolutions.length > 0 && (
        <span>
          {t('Resolution')} · {model.resolutions.join(' / ')}
        </span>
      )}
      {model.durations.length > 0 && (
        <span>
          {t('Clip length')} · {durationLabel(model.durations)}
        </span>
      )}
      {references.map((text) => (
        <strong key={text}>{text}</strong>
      ))}
      {model.advancedRequired.length > 0 && (
        <strong>
          {t('Advanced')} · {t('Required')} ·{' '}
          {model.advancedRequired.join(', ')}
        </strong>
      )}
    </div>
  )
}

export function ModelDetails(props: ModelDetailsProps) {
  const { t } = useTranslation()
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    panel.current?.focus({ preventScroll: true })
  }, [])
  const { model } = props
  const info = mediaInfo(model.id)
  const variantLabels: Record<string, string> = {
    '-t2v': t('Text to Video'),
    '-i2v': t('Image to Video'),
    '-v2v': t('Video to Video'),
    '-r2v': t('Reference Video'),
    '-ref': t('Reference Video'),
    '-i2v-ref': t('Reference Video'),
    '-extend': t('Video extension'),
    '-videoedit': t('Video editing'),
    '-edit':
      model.endpoint === 'videos' ? t('Video editing') : t('Image editing'),
    '-lip-sync': t('Lip sync'),
    '-object-swap': t('Object replacement'),
    '-motion-transfer': t('Motion transfer'),
    '-layer': t('Layer separation'),
  }
  const family = info
    ? props.models.filter(
        (candidate) => mediaInfo(candidate.id)?.family === info.family
      )
    : []
  const reference = mediaRate(model.pricing, props.groupRatio)
  const examples = model.promptSupported ? modelExamples(model) : []
  const Kind = model.endpoint === 'videos' ? Video : ImageIcon
  return (
    <section
      id='mc-model-details'
      ref={panel}
      tabIndex={-1}
      className='mc-details'
      aria-label={t('Model details')}
      onKeyDown={(event) => {
        if (event.key === 'Escape') props.onClose()
      }}
    >
      <header className='mc-details-heading'>
        {info && <img src={info.cover} alt='' />}
        <div className='min-w-0 flex-1'>
          <h2>{model.name}</h2>
          <div className='flex items-center gap-1'>
            <span className='mc-provider'>
              {info?.provider ?? model.provider} ·{' '}
            </span>
            <code>{model.id}</code>
            <CopyButton
              className='size-6'
              value={model.id}
              aria-label={t('Copy model name')}
            />
          </div>
        </div>
        <a
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
          aria-label={t('Model documentation')}
          title={t('Model documentation')}
          href={model.docs}
          target='_blank'
          rel='noreferrer'
        >
          {t('API')}
          <ExternalLink />
        </a>
        <Button
          variant='ghost'
          size='icon'
          aria-label={t('Close panel')}
          onClick={props.onClose}
        >
          <X />
        </Button>
      </header>
      <div className='mc-details-body'>
        {info && family.length > 1 && (
          <div
            className='mc-variants'
            role='group'
            aria-label={t('Model variants')}
          >
            {family.map((variant) => {
              const label = variantLabels[variant.id.slice(info.family.length)]
              return (
                <Button
                  key={variant.id}
                  size='sm'
                  variant='outline'
                  aria-label={variant.name}
                  aria-pressed={model.id === variant.id}
                  title={variant.id}
                  onClick={() => props.onPick(variant)}
                >
                  {label ?? variant.name}
                </Button>
              )
            })}
          </div>
        )}
        <ModelInputs model={model} />
        <div className='mc-details-usage'>
          {reference && (
            <b>
              <Coins aria-hidden />
              {props.groupRatio === undefined && `${t('Base Price')} · `}
              {reference}
            </b>
          )}
          <span>{t('The final estimate appears before submission.')}</span>
        </div>
        {examples.length > 0 && (
          <>
            <h3>{t('Try these prompts')}</h3>
            <div className='mc-prompts' key={model.id}>
              {examples.map((example) => (
                <Button
                  key={example.title}
                  variant='outline'
                  className='mc-prompt-card'
                  aria-label={`${t('Use this prompt')} · ${example.title}`}
                  title={example.prompt}
                  onClick={() => props.onPrompt(example.prompt)}
                >
                  <span className='mc-prompt-cover'>
                    <img src={example.cover} alt='' loading='lazy' />
                    <span>
                      <Kind aria-hidden />
                      {model.endpoint === 'videos' ? t('Video') : t('Image')}
                    </span>
                  </span>
                  <span className='mc-prompt-body'>
                    <strong>
                      {example.title}
                      <ArrowUpRight aria-hidden />
                    </strong>
                    <span>{example.prompt}</span>
                  </span>
                </Button>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
