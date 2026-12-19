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
import { z } from 'zod'

import { useAuthStore } from '@/stores/auth-store'

const storageKey = 'meshkey:canvas:handoff'
const pendingDraft = z.object({
  expiresAt: z.number(),
  owner: z.number().nullable(),
  draft: z.object({
    kind: z.enum(['image', 'video', 'upscale']).optional(),
    model: z.string().optional(),
    details: z.boolean().optional(),
    prompt: z.string().optional(),
    image: z
      .string()
      .refine((url) => {
        const image = new URL(url, window.location.origin)
        return (
          image.origin === window.location.origin &&
          /^\/mk\/v1\/[a-z-]+\.webp$/.test(image.pathname)
        )
      })
      .optional(),
  }),
})

export type CanvasDraft = z.infer<typeof pendingDraft>['draft']

// A sign-in redirect can reload the page. Keep prompts out of the URL and
// provide a same-page fallback when storage is disabled.
let memoryDraft: string | null = null

export function saveCanvasDraft(draft?: CanvasDraft) {
  memoryDraft = draft
    ? JSON.stringify({
        expiresAt: Date.now() + 15 * 60 * 1000,
        owner: useAuthStore.getState().auth.user?.id ?? null,
        draft,
      })
    : null
  try {
    sessionStorage.removeItem(storageKey)
    if (memoryDraft) sessionStorage.setItem(storageKey, memoryDraft)
    memoryDraft = null
  } catch {
    // Navigation can continue with the in-memory draft.
  }
}

export function consumeCanvasDraft(): CanvasDraft | null {
  const fallback = memoryDraft
  memoryDraft = null
  try {
    const raw = fallback ?? sessionStorage.getItem(storageKey)
    if (!raw) return null
    if (!fallback) sessionStorage.removeItem(storageKey)

    const { draft, owner, expiresAt } = pendingDraft.parse(JSON.parse(raw))
    if (expiresAt <= Date.now()) return null
    if (owner !== null && owner !== useAuthStore.getState().auth.user?.id) {
      return null
    }
    return draft
  } catch {
    return null
  }
}
