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
import { ArrowUpRight, Coins, Layers, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { familyRate, type MediaInfo } from '@/features/canvas/media'
import { useSystemConfigStore } from '@/stores/system-config-store'

import { parseTags } from '../lib/filters'
import type { PricingModel } from '../types'

import './media-card.css'

const providerColors: Record<string, string> = {
  Google: '#74b7ff',
  ByteDance: '#d897ff',
  OpenAI: '#61e7b7',
  Alibaba: '#ff9554',
  Kling: '#71dff7',
  MiniMax: '#ff7d9d',
  xAI: '#e4e4e7',
}

export function MediaCard(props: {
  info: MediaInfo
  models: PricingModel[]
  ratio: number
  search?: string
  canvasVisible?: boolean
  onClick: (id: string, operation?: string, action?: 'trial') => void
}) {
  const { t } = useTranslation()
  useSystemConfigStore((state) => state.config.currency)
  const { info, models } = props
  const modes = [
    ['文生图', t('Text to Image')],
    ['图生图', t('Image to Image'), '-edit'],
    ['文生视频', t('Text to Video'), '-t2v'],
    ['图生视频', t('Image to Video'), '-i2v'],
    ['视频编辑', t('Video editing'), '-edit'],
    ['视频延长', t('Video extension'), '-extend'],
    ['超分辨率', t('Upscaling')],
    ['图层拆分', t('Layer separation')],
    ['口型同步', t('Lip sync')],
  ]
  const variants = models.map((model) => ({
    id: model.model_name,
    tags: parseTags(model.tags),
  }))
  const query = props.search?.trim().toLowerCase()
  // Prefer an exact search result, then a text-only entry point for the series.
  const primary =
    variants.find((v) => v.id.toLowerCase() === query) ??
    variants.find(
      (v) => v.tags.includes('文生视频') || v.tags.includes('文生图')
    ) ??
    variants[0]
  const action = props.canvasVisible ? t('Use in canvas') : t('Details')
  const rate = familyRate(
    variants.map((v) => v.id),
    props.ratio
  )
  return (
    <article className='mk-series' data-family={info.family}>
      <img alt='' loading='lazy' decoding='async' src={info.cover} />
      <div className='mk-series-meta'>
        <span>
          <Layers size={13} aria-hidden />
          {variants.length === 1
            ? t('1 model')
            : t('{{count}} models', { count: variants.length })}
        </span>
        <span>
          <i
            style={{ background: providerColors[info.provider] ?? '#f9b67e' }}
          />
          {info.provider}
        </span>
      </div>
      <div className='mk-series-content'>
        <h3>
          <button
            type='button'
            aria-label={`${info.title} · ${action}`}
            title={`${action} · ${primary.id}`}
            onClick={() => props.onClick(primary.id)}
          >
            {info.title}
            <ArrowUpRight size={18} aria-hidden />
          </button>
        </h3>
        <div className='mk-series-rate'>
          <Coins size={14} aria-hidden />
          <span>{rate}</span>
        </div>
        <div className='mk-series-actions'>
          <div className='mk-series-modes'>
            {modes.map(([tag, label, suffix]) => {
              const matches = variants.filter((v) => v.tags.includes(tag))
              const target =
                matches.find((v) => v.id.toLowerCase() === query) ??
                matches.find((v) => suffix && v.id.endsWith(suffix)) ??
                matches[0]
              if (!target) return null
              return (
                <button
                  type='button'
                  key={tag}
                  title={`${action} · ${target.id}`}
                  aria-label={`${info.title} · ${label}`}
                  onClick={() => props.onClick(target.id, tag)}
                >
                  {label}
                </button>
              )
            })}
          </div>
          {props.canvasVisible && (
            <Button
              type='button'
              size='sm'
              className='mk-series-try'
              aria-label={`${t('Try model')} · ${info.title}`}
              title={`${t('Try model')} · ${primary.id}`}
              onClick={() => props.onClick(primary.id, undefined, 'trial')}
            >
              <Sparkles aria-hidden data-icon='inline-start' />
              {t('Try model')}
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}
