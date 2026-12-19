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
import { FileEditIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { Dialog } from '@/components/dialog'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { Button } from '@/components/ui/button'

import type { CanvasModel } from './catalog'
import type { Draft } from './editor'
import {
  loadLocalDraft,
  promptLink,
  saveLocalDraft,
  type LocalDraft,
} from './project'

type DraftAction = 'replace' | 'delete' | 'restore'

export function DraftDialog(props: {
  owner: number
  draft: Draft
  model?: CanvasModel
  busy: boolean
  onRestore: (saved: LocalDraft) => void
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState<ReturnType<typeof loadLocalDraft>>(null)
  const [action, setAction] = useState<DraftAction>()
  const current = props.draft
  const stored = saved && typeof saved === 'object' ? saved : null
  const exists = !!stored || saved === 'damaged'
  let saveHint = ''
  if (open && props.model?.promptSupported === false) {
    saveHint = t('This model uses reference media only.')
  } else if (open && !current.prompt.trim()) {
    saveHint = t('Enter a prompt for this model.')
  } else if (open && promptLink.test(current.prompt)) {
    saveHint = t('Remove links from the prompt before saving.')
  }
  const storageError = t('Browser storage is unavailable or full.')
  const actions = {
    replace: t('Replace draft'),
    delete: t('Delete draft'),
    restore: t('Restore draft'),
  }

  function apply(next: DraftAction) {
    setAction(undefined)
    if (next === 'restore') {
      if (!stored) return
      props.onRestore(stored)
    } else {
      const draft =
        next === 'delete'
          ? null
          : { ...current, model: current.model ?? props.model?.id }
      if (!saveLocalDraft(props.owner, draft)) {
        toast.error(storageError)
        return
      }
      toast.success(
        next === 'delete' ? t('Deleted successfully') : t('Saved successfully')
      )
    }
    setOpen(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setSaved(loadLocalDraft(props.owner))
        setOpen(next)
      }}
      title={t('Local draft')}
      description={t(
        'This browser stores one draft per account with only the prompt, mode, model and basic settings. Avoid sensitive text.'
      )}
      contentClassName='sm:max-w-lg'
      footerClassName='sm:flex-wrap'
      trigger={
        <Button
          variant='ghost'
          className='mc-top-action'
          disabled={props.busy}
          title={t('Local draft')}
          aria-label={t('Local draft')}
        >
          <HugeiconsIcon
            icon={FileEditIcon}
            data-icon='inline-start'
            aria-hidden='true'
          />
          <span>{t('Local draft')}</span>
        </Button>
      }
      footer={
        <>
          {exists && (
            <Button variant='destructive' onClick={() => setAction('delete')}>
              {actions.delete}
            </Button>
          )}
          {stored && (
            <Button variant='outline' onClick={() => setAction('restore')}>
              {actions.restore}
            </Button>
          )}
          <Button
            disabled={saved === 'unavailable' || !!saveHint}
            onClick={() => (exists ? setAction('replace') : apply('replace'))}
          >
            {exists ? actions.replace : t('Save draft')}
          </Button>
        </>
      }
    >
      {stored && (
        <div className='bg-muted flex flex-col gap-2 rounded-lg p-3 text-sm wrap-anywhere'>
          <span className='text-muted-foreground text-xs'>
            {[
              {
                image: t('Image generation'),
                video: t('Video creation'),
                upscale: t('Upscale media'),
              }[stored.kind],
              stored.model,
              stored.ratio,
              stored.resolution,
              stored.duration && `${stored.duration}s`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
          <p className='max-h-40 overflow-y-auto whitespace-pre-wrap'>
            {stored.prompt}
          </p>
        </div>
      )}
      {saved === null && (
        <EmptyState className='min-h-28' title={t('No draft saved yet.')} />
      )}
      {typeof saved === 'string' && (
        <ErrorState
          className='min-h-28'
          title={
            saved === 'damaged'
              ? t('This draft is damaged. Delete or replace it.')
              : storageError
          }
        />
      )}
      {saveHint && saved !== 'unavailable' && (
        <p role='status' className='text-muted-foreground mt-2 text-sm'>
          {saveHint}
        </p>
      )}
      {action && (
        <ConfirmDialog
          open
          onOpenChange={(next) => {
            if (!next) setAction(undefined)
          }}
          title={actions[action]}
          desc={
            action === 'restore'
              ? t(
                  'Restoring replaces the current inputs. Add references and advanced settings again.'
                )
              : t('This action cannot be undone.')
          }
          destructive={action === 'delete'}
          confirmText={actions[action]}
          handleConfirm={() => apply(action)}
        />
      )}
    </Dialog>
  )
}
