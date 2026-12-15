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
import { useReactFlow, type NodeProps } from '@xyflow/react'
import {
  ArrowDownToLine,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Expand,
  Film,
  Image as ImageIcon,
  ImagePlus,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  ScanLine,
  X,
} from 'lucide-react'
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ComponentProps,
} from 'react'
import { useTranslation } from 'react-i18next'

import { Canvas as FlowCanvas } from '@/components/ai-elements/canvas'
import { Node as NodeCard } from '@/components/ai-elements/node'
import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'
import { studioContent, type Work } from '@/features/studio/media'
import { getTaskArtifacts } from '@/features/usage-logs/api'
import type { TaskArtifact } from '@/features/usage-logs/types'
import { formatQuota } from '@/lib/format'

import { finished, readTasks } from './api'
import type { CanvasKind } from './catalog'
import type { CardInfo, CardNode } from './project'

type BoardActions = {
  owner: number
  remove: (id: string) => void
  remix: (item: CardInfo) => void
  useSource: (item: CardInfo, url: string, kind: CanvasKind) => void
}
const Actions = createContext<BoardActions | null>(null)

function useActions() {
  const actions = useContext(Actions)
  if (!actions) throw new Error('Missing canvas actions')
  return actions
}

function Media({
  url,
  video,
  label,
  expanded,
}: {
  url: string
  video: boolean
  label: string
  expanded?: boolean
}) {
  if (video) {
    return (
      <video
        src={url}
        className='nodrag'
        playsInline
        preload='metadata'
        controls
        controlsList='nodownload'
        aria-label={label}
      />
    )
  }
  return (
    <img
      src={url}
      className={expanded ? 'is-full' : ''}
      alt={label}
      referrerPolicy='no-referrer'
      draggable={false}
    />
  )
}

function Result({
  item,
  artifacts,
}: {
  item: CardInfo
  artifacts: TaskArtifact[]
}) {
  const { t } = useTranslation()
  const actions = useActions()
  const [index, setIndex] = useState(0)
  const [preview, setPreview] = useState(false)
  const file = artifacts[index] ?? artifacts[0]
  if (!file) return <span>{t('No preview available')}</span>
  const url = file.content_url
  const video = file.type === 'video'
  const buttons = (
    <>
      {artifacts.length > 1 && (
        <div className='mc-counter'>
          <Button
            variant='ghost'
            size='icon-xs'
            aria-label={t('Previous')}
            onClick={() =>
              setIndex((i) => (i + artifacts.length - 1) % artifacts.length)
            }
          >
            <ChevronLeft />
          </Button>
          <span>
            {index + 1}/{artifacts.length}
          </span>
          <Button
            variant='ghost'
            size='icon-xs'
            aria-label={t('Next')}
            onClick={() => setIndex((i) => (i + 1) % artifacts.length)}
          >
            <ChevronRight />
          </Button>
        </div>
      )}
      <Button
        variant='ghost'
        size='icon-sm'
        render={
          <a href={url} download rel='noopener noreferrer' target='_blank' />
        }
        aria-label={t('Download')}
        title={t('Download')}
      >
        <ArrowDownToLine />
      </Button>
    </>
  )
  return (
    <>
      <div className='mc-result'>
        <Media video={video} label={item.model} url={url} />
        <Button
          size='icon-sm'
          className='mc-expand nodrag'
          onClick={() => setPreview(true)}
          aria-label={t('Preview')}
        >
          <Expand />
        </Button>
      </div>
      <div className='mc-result-tools nodrag'>
        <Button
          size='sm'
          variant='ghost'
          onClick={() =>
            actions.useSource(item, url, video ? 'video' : 'image')
          }
        >
          <ImagePlus />
          {t('Use as reference')}
        </Button>
        {!video && (
          <Button
            size='icon-sm'
            variant='ghost'
            title={t('Video creation')}
            aria-label={t('Video creation')}
            onClick={() => actions.useSource(item, url, 'video')}
          >
            <Film />
          </Button>
        )}
        {!video && (
          <Button
            size='icon-sm'
            variant='ghost'
            title={t('Upscale')}
            aria-label={t('Upscale')}
            onClick={() => actions.useSource(item, url, 'upscale')}
          >
            <ScanLine />
          </Button>
        )}
        {buttons}
      </div>
      <Dialog
        title={item.model}
        open={preview}
        onOpenChange={setPreview}
        contentClassName='sm:max-w-4xl'
        footer={<div className='flex items-center gap-2'>{buttons}</div>}
      >
        <div className='mc-full nodrag'>
          <Media video={video} label={item.model} url={url} expanded />
        </div>
        {item.prompt && (
          <p className='mt-3 text-sm break-words'>{item.prompt}</p>
        )}
      </Dialog>
    </>
  )
}

function TaskResult({ item }: { item: CardInfo }) {
  const { t } = useTranslation()
  const { owner } = useActions()
  const client = useQueryClient()
  const task = useQuery({
    queryKey: ['canvas', owner, 'task', item.id],
    queryFn: async () => {
      const [record] = await readTasks(owner, item.id)
      if (!record) throw new Error('missing_task')
      return record
    },
    retry: 2,
    staleTime: 3000,
    refetchInterval: ({ state }) =>
      finished(state.data?.status) || state.status === 'error'
        ? false
        : Math.min(15000, 3000 + state.dataUpdateCount * 1000) +
          Math.random() * 600,
    refetchOnWindowFocus: true,
  })
  const status = task.data?.status
  const files = useQuery({
    queryKey: ['canvas', owner, 'artifacts', item.id],
    queryFn: async () => {
      const response = await getTaskArtifacts(item.id)
      const list = response.artifacts.filter(
        (file) => file.type === 'image' || file.type === 'video'
      )
      if (!list.length) throw new Error('missing_artifact')
      return list
    },
    enabled: status === 'SUCCESS',
    staleTime: 300000,
    retry: 2,
  })
  useEffect(() => {
    if (finished(status)) {
      void client.invalidateQueries({ queryKey: ['canvas', owner, 'account'] })
    }
  }, [status, client, owner])
  if (status === 'SUCCESS' && files.data) {
    return (
      <>
        <Result item={item} artifacts={files.data} />
        {task.data && (
          <small className='mc-spent'>
            {t('Cost')} · {formatQuota(task.data.quota)}
          </small>
        )}
      </>
    )
  }
  if (task.isError || files.isError) {
    return (
      <div className='mc-pending nodrag'>
        <span>{t('Could not load this result.')}</span>
        <Button
          variant='outline'
          size='sm'
          onClick={() => void (task.isError ? task : files).refetch()}
        >
          <RefreshCw />
          {t('Refresh')}
        </Button>
        <Link to='/usage-logs/$section' params={{ section: 'task' }}>
          {t('Task logs')}
        </Link>
      </div>
    )
  }
  if (status !== 'SUCCESS' && finished(status)) {
    return (
      <div className='mc-pending nodrag'>
        <span>{t('Generation failed')}</span>
        <p>{task.data?.fail_reason?.slice(0, 160)}</p>
        <Link to='/usage-logs/$section' params={{ section: 'task' }}>
          {t('Task logs')}
        </Link>
      </div>
    )
  }
  return (
    <div role='status' className='mc-pending'>
      <LoaderCircle className='animate-spin' />
      {status === 'IN_PROGRESS' ? t('Generating…') : t('Processing')}
      {task.data?.progress && <small>{task.data.progress}</small>}
    </div>
  )
}

function MediaCard({ data }: NodeProps<CardNode>) {
  const { t } = useTranslation()
  const actions = useActions()
  return (
    <NodeCard handles={{ target: true, source: true }} className='mc-card'>
      <header>
        {data.kind === 'video' ? <Clapperboard /> : <ImageIcon />}
        <strong>{data.model}</strong>
        {!data.source && (
          <Button
            className='nodrag'
            size='icon-xs'
            variant='ghost'
            title={t('Reuse settings')}
            aria-label={t('Reuse settings')}
            onClick={() => actions.remix(data)}
          >
            <RotateCcw />
          </Button>
        )}
        <Button
          className='nodrag'
          size='icon-xs'
          variant='ghost'
          title={t('Remove from canvas')}
          aria-label={t('Remove from canvas')}
          onClick={() => actions.remove(data.id)}
        >
          <X />
        </Button>
      </header>
      {data.source ? (
        <Result
          item={data}
          artifacts={[
            {
              key: 'source',
              type: data.kind === 'video' ? 'video' : 'image',
              content_url: data.source,
            },
          ]}
        />
      ) : (
        <TaskResult item={data} />
      )}
    </NodeCard>
  )
}

const types = { media: MediaCard }
function Center({ focus }: { focus?: { id: string } }) {
  const { fitView } = useReactFlow()
  useEffect(() => {
    if (!focus) return
    const frame = window.requestAnimationFrame(
      () =>
        void fitView({
          nodes: [{ id: focus.id }],
          duration: 260,
          padding: 0.16,
          maxZoom: 1,
        })
    )
    return () => window.cancelAnimationFrame(frame)
  }, [focus, fitView])
  return null
}

export function Board(
  props: BoardActions & {
    nodes: CardNode[]
    onNodesChange: NonNullable<
      ComponentProps<typeof FlowCanvas>['onNodesChange']
    >
    focus?: { id: string }
  }
) {
  const edges = props.nodes.flatMap((n) =>
    n.data.parent && props.nodes.some((p) => p.id === n.data.parent)
      ? [
          {
            id: `link-${n.id}`,
            source: n.data.parent,
            target: n.id,
            style: { stroke: 'var(--primary)', strokeWidth: 1.7 },
            selectable: false,
          },
        ]
      : []
  )
  return (
    <Actions.Provider value={props}>
      <FlowCanvas
        nodeTypes={types}
        nodes={props.nodes}
        edges={edges}
        panOnDrag
        panOnScroll={false}
        selectionOnDrag={false}
        minZoom={0.12}
        maxZoom={2.5}
        fitViewOptions={{ padding: 0.16, maxZoom: 1 }}
        onNodesChange={props.onNodesChange}
        nodesConnectable={false}
        deleteKeyCode={null}
        className='mc-flow'
      >
        <Center focus={props.focus} />
      </FlowCanvas>
    </Actions.Provider>
  )
}

export function Starters({ choose }: { choose: (work: Work) => void }) {
  const { t } = useTranslation()
  const { gallery } = studioContent(t)
  const examples = [
    { id: 'portrait', label: t('Image generation'), icon: ImageIcon },
    { id: 'alpine', label: t('Video creation'), icon: Film },
    { id: 'fox', label: t('Upscale media'), icon: ScanLine },
  ]
  return (
    <div className='mc-inspire'>
      <h2>{t('Start with an idea')}</h2>
      <div className='mc-samples'>
        {examples.map(({ id, label, icon: Icon }) => {
          const work = gallery.find((w) => w.id === id)
          if (!work) return null
          return (
            <Button
              key={id}
              variant='ghost'
              className='mc-sample'
              onClick={() => choose(work)}
              title={work.title}
            >
              <img src={`/mk/v1/${id}.webp`} alt='' draggable={false} />
              {id === 'fox' && (
                <span className='mc-split' aria-hidden>
                  <ScanLine />
                </span>
              )}
              <span className='mc-example-label'>
                <Icon />
                {label}
              </span>
              <ArrowUpRight className='mc-example-go' />
            </Button>
          )
        })}
      </div>
      <p>{t('Select a starting point or describe your own idea below.')}</p>
    </div>
  )
}
