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
import type { Node } from '@xyflow/react'
import { z } from 'zod'

import type { TaskLog } from '@/features/usage-logs/types'

import { canvasModels, type CanvasKind } from './catalog'
import type { CanvasInput } from './payload'

const taskInfo = z.object({
  id: z.string().regex(/^[\w-]{1,255}$/),
  model: z.string().max(180),
  kind: z.enum(['image', 'video', 'upscale']),
  parent: z.string().max(255).optional(),
  position: z.object({ x: z.number(), y: z.number() }),
})

export type CardInfo = z.infer<typeof taskInfo> & {
  settings?: Pick<CanvasInput, 'ratio' | 'resolution' | 'duration' | 'advanced'>
  prompt?: string
  source?: string
}
export type CardNode = Node<CardInfo, 'media'>
const storageKey = (owner: number) => `meshkey:canvas:board:1:${owner}`
export function mediaNode(item: CardInfo): CardNode {
  return { id: item.id, type: 'media', position: item.position, data: item }
}
export function loadBoard(owner: number) {
  try {
    const items = z
      .array(taskInfo)
      .max(36)
      .parse(JSON.parse(localStorage.getItem(storageKey(owner)) || '[]'))
    return items.map(mediaNode)
  } catch {
    return []
  }
}
export function saveBoard(owner: number, nodes: CardNode[]) {
  // Keep only positioning and task identifiers. Prompts, signed URLs and local files stay in memory.
  try {
    const items = nodes
      .filter((n) => !n.data.source)
      .slice(-36)
      .map((n) => taskInfo.parse({ ...n.data, position: n.position }))
    localStorage.setItem(storageKey(owner), JSON.stringify(items))
  } catch {
    /* Device storage may be disabled. */
  }
}

// Keep opt-in drafts separate from both board layout and Studio handoffs.
const draftKey = (owner: number) => `meshkey:canvas:draft:1:${owner}`
export const promptLink = /(?:\/\/|https?:|www\.|blob:|data:|file:|mailto:)\S/i
const localDraft = z
  .object({
    kind: taskInfo.shape.kind,
    model: z
      .string()
      .max(180)
      .regex(/^[\w.-]+$/)
      .optional(),
    prompt: z
      .string()
      .max(50000)
      .refine((text) => text.trim() !== '' && !promptLink.test(text)),
    ratio: z.string().optional(),
    resolution: z.string().optional(),
    duration: z.number().optional(),
  })
  .refine((draft) => {
    // Validate options against the catalog. Workspace separately enforces
    // current account access and never substitutes another selected model.
    const model = draft.model
      ? canvasModels([draft.model], draft.kind)[0]
      : undefined
    return (
      model?.promptSupported !== false &&
      (draft.ratio === undefined || model?.ratios.includes(draft.ratio)) &&
      (draft.resolution === undefined ||
        model?.resolutions.includes(draft.resolution)) &&
      (draft.duration === undefined ||
        model?.durations.includes(draft.duration))
    )
  })

export type LocalDraft = z.infer<typeof localDraft>

export function loadLocalDraft(
  owner: number
): LocalDraft | null | 'damaged' | 'unavailable' {
  let raw: string | null
  try {
    raw = localStorage.getItem(draftKey(owner))
  } catch {
    return 'unavailable'
  }
  if (raw === null) return null
  try {
    return localDraft.parse(JSON.parse(raw))
  } catch {
    return 'damaged'
  }
}

export function saveLocalDraft(
  owner: number,
  draft: LocalDraft | null
): boolean {
  try {
    const key = draftKey(owner)
    if (draft === null) {
      localStorage.removeItem(key)
    } else {
      // z.object strips files, references and advanced JSON.
      localStorage.setItem(key, JSON.stringify(localDraft.parse(draft)))
    }
    return true
  } catch {
    return false
  }
}

export function modelOf(task: TaskLog) {
  return (
    task.properties?.origin_model_name ||
    task.properties?.upstream_model_name ||
    task.action
  )
}

export const kinds: CanvasKind[] = ['image', 'video', 'upscale']
export async function imageData(file: File): Promise<string> {
  if (
    file.size > 6 * 1024 * 1024 ||
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
  ) {
    throw new Error('invalid_image')
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.addEventListener('load', () => resolve(String(reader.result)))
    reader.addEventListener('error', () => reject(new Error('read_failed')))
    reader.readAsDataURL(file)
  })
}
