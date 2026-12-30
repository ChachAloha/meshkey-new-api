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
import { ArrowUpRight, Handshake, Headset, ShieldCheck } from 'lucide-react'
import { type ReactElement, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Button, buttonVariants } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'

import { partnershipsEmail, supportEmail } from './content'

const businessTopic = 'Business partnerships'
const topics = [
  'Canvas and generation',
  'Account and credits',
  'Model access',
  'API support',
  'Privacy and data requests',
  'Report content or a rights issue',
  businessTopic,
]

export function Contact(): ReactElement {
  const { t } = useTranslation('meshkey-info')
  const [topic, setTopic] = useState(topics[0])
  const [message, setMessage] = useState('')
  const subject = `MeshKey · ${t(topic)}`
  const text = message.trim()
  const business = topic === businessTopic
  const recipient = business ? partnershipsEmail : supportEmail
  const draft = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`
  const inboxes = [
    {
      title: t('After-sales and technical support'),
      icon: Headset,
      email: supportEmail,
      description: t(
        'For account, billing, generation and API issues, or to make a privacy request.'
      ),
    },
    {
      title: t('Business partnerships'),
      icon: Handshake,
      email: partnershipsEmail,
      description: t(
        'For enterprise access, model partnerships and project proposals.'
      ),
    },
  ]
  let placeholder = t(
    'For a generation issue, include the model, task ID and approximate time.'
  )
  if (business) {
    placeholder = t(
      'Tell us about your team, your project and how you would like to work together.'
    )
  } else if (topic === 'Model access') {
    placeholder = t(
      'Which model do you need access to, and how do you plan to use it?'
    )
  } else if (topic !== topics[0]) {
    placeholder = t('How can we help?')
  }

  return (
    <div className='mt-9 grid items-start gap-9 lg:grid-cols-[2fr_3fr] lg:gap-16'>
      <div className='grid min-w-0 gap-6 sm:grid-cols-2 lg:grid-cols-1'>
        {inboxes.map((inbox) => (
          <section
            key={inbox.email}
            className='border-border flex min-w-0 flex-col items-start border-t pt-5'
          >
            <h2 className='flex items-center gap-2.5 text-lg font-semibold'>
              <inbox.icon
                className='text-primary size-5 shrink-0'
                aria-hidden
              />
              {inbox.title}
            </h2>
            <p className='text-muted-foreground mt-2 mb-1 text-sm leading-6'>
              {inbox.description}
            </p>
            <div className='mt-auto flex max-w-full items-center gap-1'>
              <a
                className='text-primary py-2 font-medium wrap-anywhere underline-offset-4 hover:underline'
                href={`mailto:${inbox.email}`}
              >
                {inbox.email}
              </a>
              <CopyButton
                value={inbox.email}
                className='text-muted-foreground size-10'
                aria-label={t('Copy {{email}}', { email: inbox.email })}
                tooltip={t('Copy email address')}
              />
            </div>
          </section>
        ))}
      </div>
      <div className='border-border bg-card min-w-0 space-y-3 rounded-2xl border p-5 sm:p-7'>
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
          className='min-h-32 resize-y px-4 py-3 leading-6'
          value={message}
          onChange={(event) => setMessage(event.currentTarget.value)}
          maxLength={800}
          placeholder={placeholder}
          aria-describedby='contact-notice'
        />
        <p
          id='contact-notice'
          className='text-muted-foreground flex items-start gap-2 text-sm leading-6'
        >
          <ShieldCheck className='mt-1 size-4 shrink-0' aria-hidden />
          {t(
            'Leave out passwords, verification codes, API keys and private media links.'
          )}
        </p>
        <p
          id='contact-recipient'
          aria-live='polite'
          className='text-muted-foreground pt-2 text-sm leading-6 wrap-anywhere'
        >
          {t('Review and send your email to {{email}} in your email app.', {
            email: recipient,
          })}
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
          <a
            href={draft}
            aria-describedby='contact-recipient'
            className={buttonVariants({ className: 'h-11 gap-2 px-4' })}
          >
            {t('Open email app')} <ArrowUpRight aria-hidden />
          </a>
        </div>
      </div>
    </div>
  )
}
