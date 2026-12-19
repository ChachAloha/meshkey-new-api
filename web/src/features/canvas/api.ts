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
import { isAxiosError } from 'axios'
import type { TFunction } from 'i18next'
import { z } from 'zod'

import { getUserTaskLogs } from '@/features/usage-logs/api'
import type { TaskLog } from '@/features/usage-logs/types'
import { api, getSelf } from '@/lib/api'

export { readSubscriptionQuota } from '@/features/subscriptions/credits'

const quoteResponse = z.object({
  quote_id: z.string().min(1),
  quota: z.number().nonnegative(),
  balance: z.number(),
  unlimited: z.boolean(),
  expires_at: z.number().positive(),
  fallback: z.boolean(),
})
export type Quote = z.infer<typeof quoteResponse>
const submission = z.object({ task_id: z.string().regex(/^[\w-]{1,255}$/) })
export type GenerationPayload = Record<string, unknown>

export class CanvasError extends Error {}

export function explainFailure(t: TFunction, error: unknown) {
  const code = error instanceof CanvasError ? error.message : ''
  switch (code) {
    case 'quote_expired':
    case 'quote_mismatch':
      return t('The estimate has expired. Request a new price.')
    case 'quote_failed':
    case 'invalid_payload':
      return t(
        'Could not price this request. Check the model settings and references.'
      )
    case 'forbidden':
    case 'model_unavailable':
      return t('This model is unavailable for your account.')
    case 'subscription_required':
      return t(
        'Generation requires an active subscription. Contact the administrator for access.'
      )
    case 'subscription_insufficient':
      return t('No single plan has enough credits for this task.')
    case 'provider_quota':
      return t(
        'The platform has insufficient generation credits. No task was created. Please contact the site administrator.'
      )
    case 'unauthorized':
      return t('Please sign in again.')
    case 'storage_full':
    case 'rate_limit':
      return t('Too many requests. Please try again later.')
    case 'key_disabled':
    case 'key_unavailable':
      return t(
        'Check the MeshKey Canvas key and your key limit on the API Keys page.'
      )
    case 'submit_unknown':
    case 'in_progress':
      return t(
        'Submission is not confirmed. Check your task log before trying again.'
      )
    case 'submit_failed':
      return t(
        'The generation request was rejected. Check your settings and task log.'
      )
    default:
      return t('The canvas service is temporarily unavailable.')
  }
}

async function send(
  action: 'quote' | 'generate',
  payload: GenerationPayload,
  quoteId?: string
) {
  try {
    const response = await api.post(
      `/api/canvas/${action}`,
      { payload, quote_id: quoteId },
      {
        timeout: action === 'generate' ? 105000 : 30000,
        skipErrorHandler: true,
        // Never replay a chargeable request on a session refresh.
        singleUseAuthorization: true,
      }
    )
    if (response.data?.success !== true) {
      throw new CanvasError(response.data?.code || 'service_unavailable')
    }
    return response.data.data as unknown
  } catch (error) {
    if (error instanceof CanvasError) throw error
    const code = isAxiosError(error) ? error.response?.data?.code : null
    if (typeof code === 'string') throw new CanvasError(code)
    throw new CanvasError(
      action === 'generate' ? 'submit_unknown' : 'service_unavailable'
    )
  }
}

export async function estimate(payload: GenerationPayload) {
  return quoteResponse.parse(await send('quote', payload))
}

export async function submit(payload: GenerationPayload, quoteId: string) {
  const result = submission.safeParse(await send('generate', payload, quoteId))
  if (!result.success) throw new CanvasError('submit_unknown')
  return result.data.task_id
}

export async function readAccount(owner: number) {
  const result = await getSelf()
  if (
    !result.success ||
    result.data?.id !== owner ||
    typeof result.data.group !== 'string' ||
    !result.data.group
  ) {
    throw new CanvasError('unauthorized')
  }
  return { group: result.data.group as string }
}

export async function readModels(group: string) {
  const { data } = await api.get('/api/user/models', {
    params: { group },
    timeout: 15000,
    skipErrorHandler: true,
  })
  if (!data?.success || !Array.isArray(data.data)) {
    throw new CanvasError('model_unavailable')
  }
  return data.data.filter(
    (id: unknown): id is string => typeof id === 'string'
  ) as string[]
}

export async function readTasks(
  owner: number,
  id?: string
): Promise<TaskLog[]> {
  const response = await getUserTaskLogs({
    p: 1,
    page_size: id ? 1 : 48,
    task_id: id,
  })
  if (!response.success || !response.data) {
    throw new CanvasError('service_unavailable')
  }
  return response.data.items.filter(
    (item): item is TaskLog =>
      'task_id' in item &&
      typeof item.task_id === 'string' &&
      item.user_id === owner &&
      item.platform?.toLowerCase() === 'meshkey' &&
      (!id || item.task_id === id)
  )
}
export function finished(status?: string) {
  return (
    status === 'SUCCESS' ||
    status === 'FAILURE' ||
    status === 'CANCELLED' ||
    status === 'CANCELED'
  )
}
