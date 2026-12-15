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
import { Boxes, CodeXml, Images, Palette } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'

// The studio's public version is independent of the New API server version.
const studioVersion = 'v1'

export function StudioReleaseNotes() {
  const { t } = useTranslation()
  const isAdmin = useAuthStore(
    (state) => (state.auth.user?.role ?? 0) >= ROLE.ADMIN
  )
  if (!isAdmin) return null

  const title = t('MeshKey {{version}} release notes', {
    version: studioVersion,
  })
  const highlights = [
    {
      icon: Palette,
      title: t('Canvas'),
      description: t(
        'Generate images and videos or upscale a reference on the canvas.'
      ),
    },
    {
      icon: Boxes,
      title: t('Model Square'),
      description: t(
        'Find models for image generation, video creation, and upscaling. Compare prices and see what each model accepts.'
      ),
    },
    {
      icon: Images,
      title: t('Inspiration gallery'),
      description: t(
        'Edit a gallery prompt and use it on the canvas or in an API example.'
      ),
    },
    {
      icon: CodeXml,
      title: t('API guide'),
      description: t(
        'Copy the request examples to submit a media task and check its result using the task ID.'
      ),
    },
  ]

  return (
    <Dialog
      trigger={
        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          title={title}
          aria-label={title}
          className='mk-version size-8 rounded-lg font-mono text-xs font-semibold'
        >
          {studioVersion}
        </Button>
      }
      title={title}
      description={t('AI creative platform')}
      contentClassName='mk-release gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-lg sm:p-0'
      headerClassName='mk-release-cover justify-end gap-2 px-5 py-5 text-white sm:px-6'
      titleClassName='text-xl leading-snug font-semibold text-balance sm:text-2xl'
      descriptionClassName='order-first text-xs font-medium tracking-wide text-orange-200'
    >
      <ul className='divide-border/70 divide-y px-5 sm:px-6'>
        {highlights.map(({ icon: Icon, title: heading, description }) => (
          <li className='flex gap-3.5 py-4' key={heading}>
            <span className='bg-primary/10 text-primary grid size-9 shrink-0 place-items-center rounded-xl'>
              <Icon className='size-[18px]' aria-hidden='true' />
            </span>
            <div>
              <h3 className='text-sm font-semibold'>{heading}</h3>
              <p className='text-muted-foreground mt-1 text-sm leading-relaxed text-pretty'>
                {description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}
