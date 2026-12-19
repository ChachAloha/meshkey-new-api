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
import { Mail, ShieldCheck } from 'lucide-react'
import { type ReactElement, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'

const topics = [
  'Canvas and generation',
  'Account and credits',
  'Model access',
  'Privacy and data requests',
  'Report content or a rights issue',
  'API and partnerships',
]

export function Contact(): ReactElement {
  const { t } = useTranslation('meshkey-info')
  const [topic, setTopic] = useState(topics[0])
  const [message, setMessage] = useState('')
  const subject = `MeshKey · ${t(topic)}`
  const text = message.trim()
  return (
    <div className='mx-auto mt-9 grid max-w-5xl items-start gap-8 md:grid-cols-[1fr_2fr] lg:gap-14'>
      <aside className='text-muted-foreground space-y-3 text-sm leading-6'>
        <p className='text-foreground flex items-center gap-2 text-base font-semibold'>
          <Mail size={18} aria-hidden className='shrink-0' />
          <span className='wrap-anywhere'>support@meshkey.example</span>
        </p>
        <p>{t('Example address only. This inbox does not receive email.')}</p>
        <h2 className='text-foreground mt-5 flex items-center gap-2 font-semibold'>
          <ShieldCheck className='text-primary size-5 shrink-0' aria-hidden />
          {t('Keep sensitive information private')}
        </h2>
        <p>
          {t(
            'Leave out passwords, verification codes, API keys, identity documents and private media links.'
          )}
        </p>
      </aside>
      <div className='min-w-0 space-y-3'>
        <Label htmlFor='contact-topic'>{t('Topic')}</Label>
        <NativeSelect
          id='contact-topic'
          className='w-full [&_select]:h-11'
          value={topic}
          onChange={(event) => setTopic(event.currentTarget.value)}
        >
          {topics.map((item) => (
            <NativeSelectOption value={item} key={item}>
              {t(item)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Label htmlFor='contact-message' className='mt-5'>
          {t('Message')}
        </Label>
        <Textarea
          id='contact-message'
          className='min-h-40 resize-y px-4 py-3 leading-6'
          value={message}
          onChange={(event) => setMessage(event.currentTarget.value)}
          maxLength={800}
          placeholder={
            topic === 'Model access'
              ? t(
                  'Which model do you need access to, and how do you plan to use it?'
                )
              : t('What happened, and what did you expect?')
          }
          aria-describedby='contact-notice'
        />
        <p id='contact-notice' className='text-muted-foreground text-sm'>
          {t('This page does not send your message.')}
        </p>
        <div className='flex flex-wrap items-center gap-3'>
          {text ? (
            <CopyButton
              size='lg'
              variant='outline'
              className='h-11 gap-2 px-4'
              value={`${subject}\n\n${text}`}
              aria-label={t('Copy message')}
            >
              {t('Copy message')}
            </CopyButton>
          ) : (
            <Button variant='outline' disabled className='h-11 px-4'>
              {t('Copy message')}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
