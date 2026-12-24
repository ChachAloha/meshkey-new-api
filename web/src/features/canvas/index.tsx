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
import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { applyNodeChanges, type NodeChange } from '@xyflow/react'
import {
  CircleAlert,
  Coins,
  History,
  Layers3,
  LoaderCircle,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'
import { pricingQuery } from '@/features/pricing/api'
import { consumeCanvasDraft } from '@/features/studio/canvas-draft'
import type { Work } from '@/features/studio/media'
import { formatGenerationQuota } from '@/features/subscriptions/credit-amount'
import { subscriptionCreditsQuery } from '@/features/subscriptions/credits'
import type { TaskLog } from '@/features/usage-logs/types'
import { formatTimestamp } from '@/lib/format'
import { useAuthStore } from '@/stores/auth-store'

import {
  CanvasError,
  estimate,
  explainFailure,
  readAccount,
  readModels,
  readTasks,
  submit,
  type GenerationPayload,
  type Quote,
} from './api'
import { Board, Starters } from './board'
import { canvasModels, type CanvasKind, type CanvasModel } from './catalog'
import { DraftDialog } from './draft-dialog'
import { Editor, type Draft } from './editor'
import { ModelDetails } from './model-details'
import { buildCanvasPayload } from './payload'
import {
  imageData,
  kinds,
  loadBoard,
  mediaNode,
  modelOf,
  saveBoard,
  type CardInfo,
  type CardNode,
} from './project'

import './canvas.css'

const empty: Draft = { kind: 'image', prompt: '' }
type Pending = {
  quote: Quote
  payload: GenerationPayload
  model: CanvasModel
  draft: Draft
}

function ChargeDialog({
  pending,
  close,
  confirm,
  busy,
}: {
  pending: Pending
  close: () => void
  confirm: () => void
  busy: boolean
}) {
  const { t } = useTranslation()
  const { quote, model, payload } = pending
  const dimensions = [
    payload.size ?? payload.aspect_ratio,
    payload[model.resolutionField],
    typeof payload.duration === 'number' ? `${payload.duration}s` : undefined,
  ]
    .filter((option) => typeof option === 'string')
    .join(' · ')
  const [expired, setExpired] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(
      () => setExpired(true),
      Math.max(0, quote.expires_at * 1000 - Date.now())
    )
    return () => window.clearTimeout(timer)
  }, [quote])
  const insufficient = !quote.unlimited && quote.balance < quote.quota
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!busy && !open) close()
      }}
      title={t('Confirm generation')}
      desc={
        <div className='mc-check'>
          <div>
            <span>{t('Model')}</span>
            <strong>{model.name}</strong>
          </div>
          {dimensions && (
            <div>
              <span>{t('Parameters')}</span>
              <strong>{dimensions}</strong>
            </div>
          )}
          <div>
            <span>
              {quote.fallback ? t('Reference hold') : t('Estimated hold')}
            </span>
            <strong className='text-primary'>
              {formatGenerationQuota(quote.quota)}
            </strong>
          </div>
          <div>
            <span>{t('Available subscription credits')}</span>
            <strong>
              {quote.unlimited
                ? t('Unlimited')
                : formatGenerationQuota(quote.balance)}
            </strong>
          </div>
          <p>
            {t(
              'Credits are reserved from one subscription. Final charges depend on usage. Failed tasks are refunded.'
            )}
          </p>
          <p>
            {t(
              'First use creates a MeshKey Canvas key for your account. You can disable it on the API Keys page.'
            )}
          </p>
          {insufficient && (
            <p>
              {t('No single plan has enough credits for this task.')}{' '}
              <Link to='/wallet'>{t('View credits')}</Link>
            </p>
          )}
          {expired && !busy && (
            <p role='status'>
              {t('The estimate has expired. Request a new price.')}
            </p>
          )}
        </div>
      }
      disabled={expired || insufficient}
      isLoading={busy}
      confirmText={
        busy ? (
          <>
            <LoaderCircle className='animate-spin' />
            {t('Processing')}
          </>
        ) : (
          <>
            <Sparkles />
            {t('Confirm and generate')}
          </>
        )
      }
      handleConfirm={confirm}
    />
  )
}

function SubscriptionQuota({ owner }: { owner: number }) {
  const { t } = useTranslation()
  const quota = useQuery(subscriptionCreditsQuery(owner))
  const plan = quota.isSuccess ? quota.data : undefined
  let amount = quota.isPending ? '…' : '—'
  if (plan?.unlimited) amount = t('Unlimited')
  else if (plan?.remaining === null) amount = t('View credits')
  else if (plan) amount = formatGenerationQuota(plan.remaining)
  return (
    <Link className='mc-funds' to='/wallet' title={t('View credits')}>
      <Coins />
      <span>
        {plan?.remaining === null
          ? t('No active subscription')
          : t('Most credits left in one plan')}
      </span>
      <b>{amount}</b>
      <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden='true' />
    </Link>
  )
}

function Recent({
  owner,
  restore,
}: {
  owner: number
  restore: (task: TaskLog) => void
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const tasks = useQuery({
    queryKey: ['canvas', owner, 'recent'],
    queryFn: () => readTasks(owner),
    enabled: open,
    staleTime: 0,
  })
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title={t('Recent creations')}
      trigger={
        <Button
          variant='ghost'
          className='mc-top-action'
          title={t('Recent creations')}
          aria-label={t('Recent creations')}
        >
          <History />
          <span>{t('Recent creations')}</span>
        </Button>
      }
      footer={
        <Button
          variant='outline'
          render={
            <Link to='/usage-logs/$section' params={{ section: 'task' }} />
          }
        >
          {t('Task logs')}
        </Button>
      }
    >
      <div className='mc-records'>
        {tasks.isLoading && <LoaderCircle className='animate-spin' />}
        {tasks.isError && (
          <Button variant='outline' onClick={() => void tasks.refetch()}>
            <RefreshCw />
            {t('Retry')}
          </Button>
        )}
        {tasks.data?.length === 0 && (
          <p>{t('Your recent media tasks will appear here.')}</p>
        )}
        {tasks.data?.map((task) => (
          <Button
            key={task.task_id}
            variant='ghost'
            title={t('Add to canvas')}
            onClick={() => {
              restore(task)
              setOpen(false)
            }}
          >
            <span>
              <strong>{modelOf(task)}</strong>
              <small>
                {formatTimestamp(task.submit_time)} · {task.status}
              </small>
            </span>
            <Plus />
          </Button>
        ))}
      </div>
    </Dialog>
  )
}

export function Canvas() {
  const owner = useAuthStore((s) => s.auth.user?.id)
  return owner ? <Workspace key={owner} owner={owner} /> : null
}

function Workspace({ owner }: { owner: number }) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const account = useQuery({
    queryKey: ['canvas', owner, 'account'],
    queryFn: () => readAccount(owner),
    refetchOnWindowFocus: 'always',
    retry: 1,
  })
  const group = account.data?.group
  const pricing = useQuery({
    ...pricingQuery({ owner, group, silent: true }),
    enabled: !!group,
  })
  const rawRatio = group && pricing.data?.group_ratio?.[group]
  const ratio = Number(String(rawRatio ?? '').trim() || Number.NaN)
  const groupRatio = Number.isFinite(ratio) && ratio >= 0 ? ratio : undefined
  const allowed = useQuery({
    queryKey: ['canvas', owner, 'models', group],
    queryFn: () => readModels(group ?? ''),
    enabled: !!group,
    staleTime: 60000,
    retry: 1,
  })
  const [draft, setDraft] = useState<Draft>(empty)
  const [nodes, setNodes] = useState<CardNode[]>(() => loadBoard(owner))
  const [focus, setFocus] = useState<{ id: string }>()
  const [showIdeas, setShowIdeas] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const detailsButton = useRef<HTMLButtonElement>(null)
  const promptInput = useRef<HTMLTextAreaElement>(null)
  const [clear, setClear] = useState(false)
  const [pending, setPending] = useState<Pending>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | CanvasError>('')
  const errorText =
    error instanceof CanvasError ? explainFailure(t, error) : error
  const checkTasks =
    error instanceof CanvasError &&
    ['submit_unknown', 'in_progress', 'submit_failed'].includes(error.message)
  const needsPlan =
    error instanceof CanvasError &&
    ['subscription_required', 'subscription_insufficient'].includes(
      error.message
    )
  useEffect(() => {
    if (needsPlan) {
      void client.invalidateQueries({
        queryKey: ['canvas', owner, 'account', 'subscription'],
      })
    }
  }, [client, needsPlan, owner])
  const lock = useRef(false)
  const models = useMemo(() => {
    // Only the account model list grants access. Prices are for display.
    const rates = new Map(
      pricing.data?.data?.map((row) => [row.model_name, row])
    )
    return canvasModels(allowed.data ?? [], draft.kind).map((item) => ({
      ...item,
      pricing: rates.get(item.id),
    }))
  }, [allowed.data, draft.kind, pricing.data])
  const model = draft.model
    ? models.find((m) => m.id === draft.model)
    : models[0]
  const loading = allowed.isPending && !account.isError
  const unavailable = account.isError || allowed.isError
  const update = (patch: Partial<Draft>) => {
    setError('')
    setDraft((current) => ({ ...current, ...patch }))
  }
  useEffect(() => {
    const saved = consumeCanvasDraft()
    if (saved) {
      setShowDetails(!!saved.model && !!saved.details)
      setDraft({
        kind: saved.kind ?? 'image',
        model: saved.model,
        prompt: saved.prompt ?? '',
        image: saved.image,
      })
    }
  }, [])
  useEffect(() => {
    if (!nodes.some((n) => n.dragging)) saveBoard(owner, nodes)
  }, [owner, nodes])

  function add(item: Omit<CardInfo, 'position'>) {
    setShowIdeas(false)
    setShowDetails(false)
    setNodes((prev) => {
      if (prev.some((n) => n.id === item.id)) return prev
      const parent = prev.find((n) => n.id === item.parent)
      const anchor = parent || prev.at(-1)
      const position = anchor
        ? { x: anchor.position.x + 390, y: anchor.position.y }
        : { x: 0, y: 0 }
      while (
        prev.some(
          (n) =>
            Math.abs(n.position.x - position.x) < 338 &&
            Math.abs(n.position.y - position.y) < 338
        )
      ) {
        position.y += 376
      }
      const capped = prev.length >= 36 ? prev.slice(-35) : prev
      return [...capped, mediaNode({ ...item, position })]
    })
    setFocus({ id: item.id })
  }
  function remove(id: string) {
    setNodes((items) => items.filter((n) => n.id !== id))
    if (draft.parent === id) {
      update({ image: undefined, video: undefined, parent: undefined })
    }
  }
  function change(kind: CanvasKind, picked?: CanvasModel) {
    if (kind === draft.kind && model && (!picked || picked.id === model.id)) {
      return
    }
    if (!model) setShowDetails(false)
    const chosen = picked ?? canvasModels(allowed.data ?? [], kind)[0]
    const image = chosen?.image === 'none' ? undefined : draft.image
    const video = chosen?.video === 'none' ? undefined : draft.video
    setError('')
    setDraft({
      kind,
      model: chosen?.id,
      prompt: draft.prompt,
      image,
      video,
      parent: image || video ? draft.parent : undefined,
    })
  }
  function choose(work: Work) {
    setError('')
    setShowIdeas(false)
    setShowDetails(false)
    setDraft(
      work.kind === 'upscale'
        ? {
            kind: 'upscale',
            prompt: '',
            image: new URL(`/mk/v1/${work.id}.webp`, window.location.origin)
              .href,
          }
        : { kind: work.kind, prompt: work.prompt }
    )
  }
  function useSource(item: CardInfo, url: string, kind: CanvasKind) {
    const isVideo = item.kind === 'video'
    const list = canvasModels(allowed.data ?? [], kind)
    const eligible = list.filter((m) =>
      isVideo ? m.video !== 'none' : m.image !== 'none'
    )
    const choice = eligible.find((m) => m.id === model?.id) ?? eligible[0]
    if (!choice) {
      toast.error(t('No compatible model is available.'))
      return
    }
    setError('')
    setDraft({
      kind,
      model: choice.id,
      prompt: kind === 'upscale' ? '' : draft.prompt,
      parent: item.id,
      ...(isVideo ? { video: url } : { image: url }),
    })
  }
  function attach(value: string, video: boolean) {
    const id = `ref-${crypto.randomUUID()}`
    const item = {
      id,
      model: video ? t('Reference video') : t('Reference image'),
      kind: video ? ('video' as const) : ('image' as const),
      source: value,
    }
    add(item)
    update({ parent: id, ...(video ? { video: value } : { image: value }) })
  }
  async function upload(file: File) {
    try {
      if (!model?.localImage) {
        toast.error(t('Select a model that accepts images.'))
        return
      }
      const data = await imageData(file)
      attach(data, false)
    } catch {
      toast.error(t('Choose a PNG, JPEG or WebP image up to 6 MiB.'))
    }
  }
  function restore(task: TaskLog) {
    const name = modelOf(task)
    const match = kinds
      .flatMap((k) => canvasModels(allowed.data ?? [], k))
      .find((m) => m.id === name || m.name === name)
    add({
      id: task.task_id,
      model: match?.id ?? name,
      kind:
        match?.kind ??
        (task.action.toLowerCase().includes('video') ? 'video' : 'image'),
    })
  }
  function remix(item: CardInfo) {
    const match = canvasModels(allowed.data ?? [], item.kind).find(
      (m) => m.id === item.model
    )
    if (!match) {
      toast.error(t('This model is unavailable for your account.'))
      return
    }
    setError('')
    const parent = nodes.find((node) => node.id === item.parent)?.data
    setDraft({
      ...item.settings,
      kind: item.kind,
      model: match.id,
      prompt: item.prompt ?? '',
      ...(parent?.source && {
        parent: parent.id,
        ...(parent.kind === 'video'
          ? { video: parent.source }
          : { image: parent.source }),
      }),
    })
  }
  async function price() {
    if (!model || lock.current || pending) return
    let payload: GenerationPayload
    try {
      payload = buildCanvasPayload(model, {
        ...draft,
        prompt: model.promptSupported ? draft.prompt : '',
      })
    } catch (e) {
      setError(
        e instanceof Error
          ? t(e.message)
          : t('Check the selected model settings.')
      )
      return
    }
    lock.current = true
    setBusy(true)
    setError('')
    try {
      const quote = await estimate(payload)
      setPending({ payload, quote, model, draft })
    } catch (e) {
      setError(e instanceof CanvasError ? e : new CanvasError('quote_failed'))
    } finally {
      setBusy(false)
      lock.current = false
    }
  }
  async function confirm() {
    if (!pending || lock.current) return
    if (pending.quote.expires_at * 1000 <= Date.now()) {
      setError(t('The estimate has expired. Request a new price.'))
      setPending(undefined)
      return
    }
    lock.current = true
    setBusy(true)
    try {
      const id = await submit(pending.payload, pending.quote.quote_id)
      const { ratio, resolution, duration, advanced } = pending.draft
      add({
        id,
        settings: {
          ratio,
          resolution,
          duration,
          advanced: advanced && advanced.length <= 16384 ? advanced : undefined,
        },
        kind:
          pending.model.endpoint === 'videos' ? 'video' : pending.draft.kind,
        model: pending.model.id,
        prompt: pending.draft.prompt,
        parent: pending.draft.parent,
      })
      void client.invalidateQueries({ queryKey: ['canvas', owner, 'account'] })
      void client.invalidateQueries({ queryKey: ['canvas', owner, 'recent'] })
    } catch (e) {
      setError(e instanceof CanvasError ? e : new CanvasError('submit_unknown'))
    } finally {
      setPending(undefined)
      setBusy(false)
      lock.current = false
    }
  }
  return (
    <div
      className='mc-workspace'
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) e.preventDefault()
      }}
      onDrop={(e) => {
        e.preventDefault()
        if (!busy && !pending && e.dataTransfer.files[0]) {
          void upload(e.dataTransfer.files[0])
        }
      }}
    >
      <div className='mc-topbar'>
        <h1>
          <Layers3 />
          {t('Canvas')}
        </h1>
        {nodes.length > 0 && (
          <>
            <Button
              variant='ghost'
              size='icon-sm'
              title={t('Clear canvas')}
              aria-label={t('Clear canvas')}
              onClick={() => setClear(true)}
            >
              <Trash2 />
            </Button>
            <Button
              variant='ghost'
              size='icon-sm'
              title={t('Start with an idea')}
              aria-label={t('Start with an idea')}
              onClick={() => {
                setShowDetails(false)
                setShowIdeas(!showIdeas)
              }}
            >
              <Sparkles />
            </Button>
          </>
        )}
        <div className='mc-top-tools'>
          <DraftDialog
            owner={owner}
            draft={draft}
            model={model}
            busy={busy || !!pending}
            onRestore={(saved) => {
              setError('')
              setShowDetails(false)
              setDraft(saved)
            }}
          />
          <Recent owner={owner} restore={restore} />
          <SubscriptionQuota owner={owner} />
        </div>
      </div>
      <div className='mc-stage'>
        {model && showDetails && (
          <ModelDetails
            model={model}
            models={models}
            groupRatio={groupRatio}
            onPick={(picked) => change(draft.kind, picked)}
            onPrompt={(prompt) => {
              update({ prompt })
              promptInput.current?.focus({ preventScroll: true })
            }}
            onClose={() => {
              setShowDetails(false)
              detailsButton.current?.focus({ preventScroll: true })
            }}
          />
        )}
        {nodes.length > 0 && !showIdeas && (
          <div className='absolute inset-0' inert={!!model && showDetails}>
            <Board
              nodes={nodes}
              focus={focus}
              owner={owner}
              useSource={useSource}
              remove={remove}
              remix={remix}
              onNodesChange={(changes: NodeChange[]) =>
                setNodes(
                  (prev) => applyNodeChanges(changes, prev) as CardNode[]
                )
              }
            />
          </div>
        )}
        {(!model || !showDetails) && (!nodes.length || showIdeas) && (
          <Starters choose={choose} />
        )}
      </div>
      <div className='mc-dock'>
        {busy && !pending && (
          <div role='status' className='mc-pricing'>
            <LoaderCircle className='animate-spin' size={16} />
            {t('Checking the price. No credits have been reserved.')}
          </div>
        )}
        {(error || unavailable || (!model && !loading)) && (
          <div role='alert' className='mc-error'>
            <CircleAlert size={17} aria-hidden />
            <span>
              {errorText ||
                (unavailable
                  ? t('Could not load your models.')
                  : t('This model is unavailable for your account.'))}
            </span>
            {unavailable && (
              <Button
                size='sm'
                variant='ghost'
                onClick={() =>
                  void (account.isError ? account : allowed).refetch()
                }
              >
                {t('Retry')}
              </Button>
            )}
            {!unavailable && checkTasks && (
              <Link to='/usage-logs/$section' params={{ section: 'task' }}>
                {t('Task logs')}
              </Link>
            )}
            {needsPlan && <Link to='/wallet'>{t('View credits')}</Link>}
            {!unavailable && !error && (
              <Button size='sm' variant='ghost' onClick={() => change('image')}>
                {t('Reset')}
              </Button>
            )}
            {error && (
              <Button
                variant='ghost'
                size='icon-xs'
                aria-label={t('Close')}
                onClick={() => setError('')}
              >
                <X />
              </Button>
            )}
          </div>
        )}
        <Editor
          draft={draft}
          model={model}
          models={models}
          groupRatio={groupRatio}
          detailsButton={detailsButton}
          promptInput={promptInput}
          showDetails={showDetails}
          toggleDetails={() => setShowDetails((current) => !current)}
          loading={loading}
          busy={busy}
          update={update}
          change={change}
          upload={upload}
          attach={attach}
          reset={() => {
            setDraft({ ...empty, kind: draft.kind })
            setShowDetails(false)
            setError('')
          }}
          generate={price}
        />
      </div>
      {pending && (
        <ChargeDialog
          pending={pending}
          busy={busy}
          close={() => setPending(undefined)}
          confirm={confirm}
        />
      )}
      <ConfirmDialog
        open={clear}
        onOpenChange={setClear}
        title={t('Clear canvas')}
        desc={t(
          'Remove the cards from this device? Tasks will keep running and remain in your task log.'
        )}
        confirmText={t('Clear')}
        handleConfirm={() => {
          setNodes([])
          setClear(false)
          setShowIdeas(false)
          update({ parent: undefined, image: undefined, video: undefined })
        }}
      />
    </div>
  )
}
