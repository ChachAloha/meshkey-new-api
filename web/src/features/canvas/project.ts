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

import type { CanvasKind } from './catalog'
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
