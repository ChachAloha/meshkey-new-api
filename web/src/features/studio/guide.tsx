import { Link } from '@tanstack/react-router'
import {
  ArrowUpRight,
  ChevronDown,
  CodeXml,
  Image,
  Scan,
  Video,
} from 'lucide-react'
import { useState, type ReactElement } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { MEDIA_ENDPOINTS } from '@/features/pricing/constants'

import './guide.css'

const models = {
  image: { id: 'gpt-image-2', name: 'GPT Image 2' },
  video: { id: 'veo3-1-fast', name: 'Veo 3.1 Fast' },
  upscale: { id: 'nano-banana-3', name: 'Nano Banana 3' },
}

type Example = {
  kind: keyof typeof models
  prompt: string
  imageUrl: string
}

type GuideProps = { example: Example | null }

function buildSample(
  example: Example,
  status: boolean
): { path: string; curl: string } {
  const resource = example.kind === 'video' ? 'videos' : 'images'
  const path = `${MEDIA_ENDPOINTS[resource].path}${status ? '/status/$TASK_ID' : '/generations'}`
  const args = [
    `curl --fail-with-body "${window.location.origin}${path}"`,
    '  -H "Authorization: Bearer $MESHKEY_API_KEY"',
  ]

  if (!status) {
    const model = models[example.kind].id
    const body =
      example.kind === 'upscale'
        ? {
            model,
            task: 'upscale',
            resolution: '4K',
            image_urls: [
              new URL(example.imageUrl, window.location.origin).href,
            ],
          }
        : {
            model,
            prompt: example.prompt,
            aspect_ratio: '16:9',
            resolution: example.kind === 'image' ? '1K' : undefined,
          }
    // Escape single quotes for a POSIX shell in addition to JSON string encoding.
    const json = JSON.stringify(body, null, 2).replaceAll("'", "'\\''")
    args.push('  -H "Content-Type: application/json"', `  -d '${json}'`)
  }
  return { path, curl: args.join(' \\\n') }
}

function Sample(props: { example: Example; selected: boolean }): ReactElement {
  const { t } = useTranslation()
  const [status, setStatus] = useState(false)
  const [expanded, setExpanded] = useState(props.selected)
  const sample = buildSample(props.example, status)
  const model = models[props.example.kind]

  return (
    <Collapsible open={expanded} onOpenChange={setExpanded}>
      <div className='mk-guide-row'>
        <div className='flex flex-wrap gap-1'>
          <Button
            variant='ghost'
            size='sm'
            aria-pressed={!status}
            onClick={() => setStatus(false)}
          >
            {t('Submit task')}
          </Button>
          <Button
            variant='ghost'
            size='sm'
            aria-pressed={status}
            onClick={() => setStatus(true)}
          >
            {t('Check status')}
          </Button>
        </div>
        <Link to='/pricing/$modelId' params={{ modelId: model.id }}>
          {model.name} <ArrowUpRight aria-hidden />
        </Link>
      </div>
      <div className='mk-guide-path'>
        <span>{status ? 'GET' : 'POST'}</span>
        <code>{sample.path}</code>
      </div>
      <p className='mk-guide-hint'>
        {status
          ? t(
              'Set TASK_ID to the returned ID. Poll at increasing intervals and read data.result on completion. Stop on failure or cancellation.'
            )
          : t(
              'Run the example and save data.task_id. Submitting a task incurs a charge.'
            )}
      </p>
      <CollapsibleContent>
        <pre className='mk-guide-code' tabIndex={0}>
          <code>{sample.curl}</code>
        </pre>
      </CollapsibleContent>
      <div className='mk-guide-row'>
        <CollapsibleTrigger render={<Button variant='ghost' size='sm' />}>
          {expanded ? t('Hide code') : t('Show code')}
          <ChevronDown className={expanded ? 'rotate-180' : ''} aria-hidden />
        </CollapsibleTrigger>
        <CopyButton
          value={sample.curl}
          size='sm'
          variant='outline'
          aria-label={t('Copy code')}
        >
          {t('Copy code')}
        </CopyButton>
      </div>
    </Collapsible>
  )
}

export function StudioGuide(props: GuideProps): ReactElement {
  const { t } = useTranslation()
  const examples: Example[] = [
    {
      kind: 'image',
      prompt: t(
        'An astronaut gazes at a rising orange sun behind a rocky ridge.'
      ),
      imageUrl: '',
    },
    {
      kind: 'video',
      prompt: t(
        'A low tracking shot follows a silver coupe through neon rain at night.'
      ),
      imageUrl: '',
    },
    { kind: 'upscale', imageUrl: '/mk/v1/fox.webp', prompt: '' },
  ]

  return (
    <div className='mk-guide'>
      <div>
        <CodeXml className='mk-guide-icon' aria-hidden />
        <h2>{t('Developer API')}</h2>
        <p>{t('Build image generation, video and upscaling into your app.')}</p>
        <Link to='/keys' className={buttonVariants({ size: 'lg' })}>
          {t('Get an API key')} <ArrowUpRight aria-hidden />
        </Link>
        <p className='mk-guide-env'>
          {t('Store your key on the server as MESHKEY_API_KEY.')}
        </p>
      </div>
      <Tabs
        key={JSON.stringify(props.example)}
        defaultValue={props.example?.kind ?? 'image'}
        className='mk-guide-panel'
      >
        <TabsList variant='line' aria-label={t('Media examples')}>
          <TabsTrigger value='image'>
            <Image aria-hidden />
            {t('Image')}
          </TabsTrigger>
          <TabsTrigger value='video'>
            <Video aria-hidden />
            {t('Video')}
          </TabsTrigger>
          <TabsTrigger value='upscale'>
            <Scan aria-hidden />
            {t('Upscaling')}
          </TabsTrigger>
        </TabsList>
        {examples.map((item) => {
          const selected = props.example?.kind === item.kind
          return (
            <TabsContent key={item.kind} value={item.kind}>
              <Sample
                example={selected && props.example ? props.example : item}
                selected={selected}
              />
            </TabsContent>
          )
        })}
      </Tabs>
    </div>
  )
}
