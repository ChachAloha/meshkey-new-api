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
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  CodeXml,
  ExternalLink,
  FileImage,
  Film,
  Image as ImageIcon,
  ImagePlus,
  LoaderCircle,
  Paperclip,
  RotateCcw,
  ScanLine,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react'
import { useRef, useState, type KeyboardEvent, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { CopyButton } from '@/components/copy-button'
import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'

import type { CanvasKind, CanvasModel } from './catalog'
import { mediaInfo, mediaRate } from './media'
import type { CanvasInput } from './payload'
import { kinds } from './project'

export type Draft = CanvasInput & {
  kind: CanvasKind
  model?: string
  parent?: string
}

const icons = { image: ImageIcon, video: Film, upscale: ScanLine }
function defaults(model: CanvasModel) {
  return {
    ratio: model.ratios[0],
    resolution: model.resolutions[0],
    duration: model.durations[0],
  }
}

function ModelPicker({
  models,
  model,
  groupRatio,
  onPick,
}: {
  models: CanvasModel[]
  model: CanvasModel
  groupRatio?: number
  onPick: (model: CanvasModel) => void
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const filtered = open
    ? models.filter((m) =>
        [m.name, m.id, m.provider]
          .join(' ')
          .toLowerCase()
          .includes(search.trim().toLowerCase())
      )
    : []
  const Icon = icons[model.kind]
  return (
    <Dialog
      title={t('Select model')}
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        setSearch('')
      }}
      trigger={
        <Button
          className='mc-choice mc-model'
          variant='outline'
          size='sm'
          title={model.id}
        >
          <Icon />
          <span>{model.name}</span>
          <ChevronDown />
        </Button>
      }
      contentClassName='sm:max-w-lg'
    >
      <div className='mc-search'>
        <Search aria-hidden />
        <Input
          type='search'
          value={search}
          aria-label={t('Search models')}
          placeholder={t('Search models')}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className='mc-options'>
        {filtered.map((m) => (
          <Button
            key={m.id}
            variant='ghost'
            aria-pressed={m.id === model.id}
            onClick={() => {
              onPick(m)
              setSearch('')
              setOpen(false)
            }}
          >
            <img
              className='mc-model-glyph'
              alt=''
              loading='lazy'
              src={mediaInfo(m.id)?.cover}
            />
            <span>
              <strong>{m.name}</strong>
              <small>
                {m.provider} · {m.id}
              </small>
              <small className='mc-model-rate'>
                {groupRatio === undefined && `${t('Base Price')} · `}
                {mediaRate(m.pricing, groupRatio)}
              </small>
            </span>
            {m.id === model.id && <Check />}
          </Button>
        ))}
        {!filtered.length && (
          <p className='p-5 text-center text-sm'>{t('No models found')}</p>
        )}
      </div>
    </Dialog>
  )
}

function Setting({
  options,
  value,
  label,
  onChange,
  suffix = '',
}: {
  options: (number | string)[]
  value?: string | number
  label: string
  onChange: (v: string) => void
  suffix?: string
}) {
  if (!options.length) return null
  return (
    <NativeSelect
      aria-label={label}
      title={label}
      value={value ?? options[0]}
      onChange={(e) => onChange(e.target.value)}
      size='sm'
    >
      {options.map((k) => (
        <NativeSelectOption key={k} value={k}>
          {k}
          {suffix}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  )
}

type ControlProps = {
  draft: Draft
  model: CanvasModel
  update: (patch: Partial<Draft>) => void
}
function Params({ draft, model, update }: ControlProps) {
  const { t } = useTranslation()
  return (
    <>
      <Setting
        label={t('Aspect ratio')}
        options={model.ratios}
        value={draft.ratio}
        onChange={(ratio) => update({ ratio })}
      />
      <Setting
        label={t('Resolution')}
        options={model.resolutions}
        value={draft.resolution}
        onChange={(resolution) => update({ resolution })}
      />
      <Setting
        label={t('Clip length')}
        options={model.durations}
        value={draft.duration}
        onChange={(duration) => update({ duration: Number(duration) })}
        suffix='s'
      />
    </>
  )
}

function Options(props: ControlProps) {
  const { t } = useTranslation()
  const { draft, model, update } = props
  const [open, setOpen] = useState(false)
  return (
    <Dialog
      title={t('Generation settings')}
      description={model.name}
      open={open}
      onOpenChange={setOpen}
      contentClassName='sm:max-w-lg'
      trigger={
        <Button
          className='mc-choice mc-advanced'
          variant='outline'
          size='icon-sm'
          title={t('Generation settings')}
          aria-label={t('Generation settings')}
        >
          <SlidersHorizontal />
          {(draft.advanced?.trim() || model.advancedRequired.length > 0) && (
            <b />
          )}
        </Button>
      }
      footer={
        <>
          <Button
            variant='outline'
            onClick={() => update({ ...defaults(model), advanced: '' })}
          >
            {t('Reset')}
          </Button>
          <Button onClick={() => setOpen(false)}>{t('Done')}</Button>
        </>
      }
    >
      <div className='mc-settings'>
        <div className='mc-setting-fields'>
          <Params {...props} />
        </div>
        {model.advancedRequired.length > 0 && (
          <p className='text-primary'>
            {t('Required')} · {model.advancedRequired.join(', ')}
          </p>
        )}
        {model.advancedFields.length > 0 && (
          <>
            <label htmlFor='mc-advanced-json'>
              <CodeXml />
              {t('Advanced')} · JSON
            </label>
            <Textarea
              id='mc-advanced-json'
              rows={5}
              value={draft.advanced ?? ''}
              className='font-mono text-xs'
              placeholder='{}'
              onChange={(e) => update({ advanced: e.target.value })}
              maxLength={12000}
              spellCheck={false}
            />
            <p>{model.advancedFields.join(' · ')}</p>
          </>
        )}
        <Button
          size='sm'
          variant='outline'
          render={<a href={model.docs} target='_blank' rel='noreferrer' />}
        >
          {t('Model documentation')}
          <ExternalLink />
        </Button>
      </div>
    </Dialog>
  )
}

export type Reference = (value: string, isVideo: boolean) => void

function ReferencePicker({
  model,
  attach,
  upload,
}: {
  model: CanvasModel
  attach: Reference
  upload: (file: File) => void
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [video, setVideo] = useState(false)
  const [url, setUrl] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const required =
    model.referenceRequired ||
    model.image === 'required' ||
    model.video === 'required'
  const videoOnly = model.image === 'none'
  if (videoOnly && model.video === 'none') return null
  const label = video ? t('Reference video') : t('Reference image')
  return (
    <Dialog
      title={t('Add reference')}
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        setVideo(videoOnly)
        setUrl('')
      }}
      contentClassName='sm:max-w-md'
      trigger={
        <Button
          className='mc-add'
          variant='ghost'
          aria-label={t('Add reference')}
          title={t('Add reference')}
        >
          <ImagePlus />
          {required && <span aria-hidden>*</span>}
        </Button>
      }
    >
      <div className='mc-settings'>
        {!videoOnly && model.video !== 'none' && (
          <div className='flex gap-2'>
            <Button
              size='sm'
              variant={video ? 'outline' : 'secondary'}
              aria-pressed={!video}
              onClick={() => {
                setVideo(false)
                setUrl('')
              }}
            >
              {t('Reference image')}
            </Button>
            <Button
              size='sm'
              variant={video ? 'secondary' : 'outline'}
              aria-pressed={video}
              onClick={() => {
                setVideo(true)
                setUrl('')
              }}
            >
              {t('Reference video')}
            </Button>
          </div>
        )}
        {!video && model.localImage && (
          <>
            <input
              hidden
              type='file'
              ref={file}
              accept='image/jpeg,image/png,image/webp'
              onChange={(e) => {
                const selected = e.target.files?.[0]
                if (selected) {
                  upload(selected)
                  setOpen(false)
                }
                e.target.value = ''
              }}
            />
            <Button
              variant='outline'
              className='mc-upload'
              onClick={() => file.current?.click()}
            >
              <FileImage />
              {t('Upload image')}
              <small>PNG · JPEG · WebP · ≤ 6 MiB</small>
            </Button>
            <p>
              {t(
                'On submission, your image gets a temporary link for the model. It expires after 20 minutes.'
              )}
            </p>
          </>
        )}
        <label htmlFor='mc-input-url'>{label} · HTTPS</label>
        <div className='flex gap-2'>
          <Input
            type='url'
            id='mc-input-url'
            placeholder='https://…'
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <Button
            disabled={!url.trim()}
            onClick={() => {
              try {
                const parsed = new URL(url.trim())
                if (
                  parsed.protocol !== 'https:' ||
                  parsed.username ||
                  parsed.password
                ) {
                  throw new Error()
                }
                attach(parsed.href, video)
                setOpen(false)
              } catch {
                toast.error(t('Enter a valid HTTPS URL.'))
              }
            }}
          >
            <Paperclip />
            {t('Add')}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

export function Editor(props: {
  draft: Draft
  models: CanvasModel[]
  model?: CanvasModel
  groupRatio?: number
  detailsButton: Ref<HTMLButtonElement>
  promptInput: Ref<HTMLTextAreaElement>
  showDetails: boolean
  toggleDetails: () => void
  busy: boolean
  loading: boolean
  update: (patch: Partial<Draft>) => void
  change: (kind: CanvasKind, model?: CanvasModel) => void
  generate: () => void
  attach: Reference
  upload: (file: File) => void
  reset: () => void
}) {
  const { t } = useTranslation()
  const { draft, model, models, update } = props
  const names = {
    image: t('Image generation'),
    video: t('Video creation'),
    upscale: t('Upscale media'),
  }
  const reference = mediaRate(
    model?.pricing,
    props.groupRatio,
    draft.duration ?? model?.durations[0],
    draft.resolution ?? model?.resolutions[0]
  )
  const hints = {
    image: t('Describe the image you want to create…'),
    video: t('Describe the scene, movement and camera…'),
    upscale: t('Add a reference to enhance its detail…'),
  }
  const keyDown = (e: KeyboardEvent) => {
    if (
      e.key === 'Enter' &&
      (e.ctrlKey || e.metaKey) &&
      !e.nativeEvent.isComposing
    ) {
      e.preventDefault()
      if (!props.busy && model) props.generate()
    }
  }
  return (
    <section className='mc-compose' aria-label={t('Canvas')}>
      <div className='mc-modes'>
        {kinds.map((kind) => {
          const Icon = icons[kind]
          return (
            <Button
              key={kind}
              size='sm'
              aria-pressed={draft.kind === kind}
              variant='ghost'
              onClick={() => props.change(kind)}
            >
              <Icon />
              {names[kind]}
            </Button>
          )
        })}
        <Button
          className='mc-clear'
          variant='ghost'
          size='icon-sm'
          title={t('Clear')}
          aria-label={t('Clear')}
          onClick={props.reset}
        >
          <RotateCcw />
        </Button>
      </div>
      <div className='mc-input-row'>
        {model && (
          <ReferencePicker
            key={model.id}
            model={model}
            upload={props.upload}
            attach={props.attach}
          />
        )}
        {draft.image && (
          <Button
            className='mc-thumbnail'
            variant='ghost'
            title={t('Remove reference')}
            aria-label={t('Remove reference')}
            onClick={() => update({ image: undefined, parent: undefined })}
          >
            <img src={draft.image} alt='' referrerPolicy='no-referrer' />
            <X />
          </Button>
        )}
        {draft.video && (
          <Button
            className='mc-thumbnail'
            variant='ghost'
            title={t('Remove reference')}
            aria-label={t('Remove reference')}
            onClick={() => update({ video: undefined, parent: undefined })}
          >
            <Film />
            <X />
          </Button>
        )}
        {model?.promptSupported === false ? (
          <p>{t('This model uses reference media only.')}</p>
        ) : (
          <Textarea
            ref={props.promptInput}
            value={draft.prompt}
            onChange={(e) => update({ prompt: e.target.value })}
            aria-label={t('Creative prompt')}
            onKeyDown={keyDown}
            maxLength={model?.promptLimit || 12000}
            placeholder={hints[draft.kind]}
            rows={2}
          />
        )}
        {model?.promptSupported !== false && draft.prompt.trim() && (
          <CopyButton value={draft.prompt} tooltip={t('Copy prompt')} />
        )}
      </div>
      {model && (
        <div className='mc-quote-bar'>
          <span aria-live='polite'>
            {reference && <Coins aria-hidden />}
            {reference &&
              props.groupRatio === undefined &&
              `${t('Base Price')} · `}
            {reference}
          </span>
          <Button
            ref={props.detailsButton}
            variant='ghost'
            size='sm'
            aria-expanded={props.showDetails}
            aria-controls={props.showDetails ? 'mc-model-details' : undefined}
            onClick={props.toggleDetails}
          >
            {t('Model details')}
            {props.showDetails ? <ChevronDown /> : <ChevronUp />}
          </Button>
        </div>
      )}
      <div className='mc-submit-row'>
        {model ? (
          <>
            <ModelPicker
              model={model}
              models={models}
              groupRatio={props.groupRatio}
              onPick={(m) => props.change(draft.kind, m)}
            />
            <div className='mc-inline-settings'>
              <Params model={model} draft={draft} update={update} />
            </div>
            <Options
              key={model.id + model.kind}
              model={model}
              draft={draft}
              update={update}
            />
          </>
        ) : (
          <small>
            {props.loading ? t('Loading…') : t('No models available')}
          </small>
        )}
        <Button
          className='mc-generate'
          aria-busy={props.busy || props.loading}
          disabled={!model || props.busy}
          onClick={props.generate}
        >
          {props.busy ? (
            <LoaderCircle className='animate-spin' />
          ) : (
            <Sparkles />
          )}
          {props.busy ? t('Processing') : t('Generate')}
        </Button>
      </div>
    </section>
  )
}
