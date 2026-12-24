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
import type { MediaPricing } from '@/features/model-pricing/media-multiplier'

import data from './models.json'

export type CanvasKind = 'image' | 'video' | 'upscale'
type Availability = 'none' | 'optional' | 'required'

export type CanvasModel = {
  id: string
  pricing?: MediaPricing
  name: string
  provider: string
  docs: string
  kind: CanvasKind
  endpoint: 'images' | 'videos'
  ratios: string[]
  resolutions: string[]
  durations: number[]
  image: Availability
  video: Availability
  localImage: boolean
  promptRequired: boolean
  promptSupported: boolean
  promptLimit?: number
  referenceRequired: boolean
  advancedFields: string[]
  advancedRequired: string[]
  imageField?: string
  videoField?: string
  resolutionField: string
}

// Only protocol data is bundled. IDs and permissions come from the signed-in
// user's New API group. Prices always come from the server-side quote endpoint.
// Models with identical request profiles share their first model's key.
type RequestProfile = {
  endpoint: string
  upscale?: boolean
  promptRequired?: boolean
  promptLimit?: number
  noPrompt?: boolean
  referenceRequired?: boolean
  imageField?: string
  imageRequired?: boolean
  videoField?: string
  videoRequired?: boolean
  resolutionField?: string
  ratios?: string[]
  resolutions?: string[]
  durations?: number[]
  advancedFields?: string[]
  advancedRequired?: string[]
}

const profiles: Record<string, RequestProfile> = data.profiles
const preferred: Record<CanvasKind, string> = {
  image: 'gpt-image-2',
  video: 'veo3-1-fast',
  upscale: 'nano-banana-3',
}

function availability(field?: string, required?: boolean): Availability {
  if (!field) return 'none'
  return required ? 'required' : 'optional'
}

export function canvasModels(
  allowedIds: readonly string[],
  kind: CanvasKind
): CanvasModel[] {
  const allowed = new Set(allowedIds)
  const models: CanvasModel[] = []
  for (const row of data.models) {
    if (!allowed.has(row.id)) continue
    const profile = profiles[row.profile ?? row.id]
    const endpoint = profile?.endpoint
    if (endpoint !== 'images' && endpoint !== 'videos') continue
    if (kind === 'upscale' && !profile.upscale) continue
    if (kind === 'video' && endpoint !== 'videos') continue
    if (kind === 'image' && endpoint !== 'images') continue

    // Only Nano Banana has a dedicated task=upscale operation. Other models
    // offering enhanced output keep their own generation/editing protocols.
    const upscale = kind === 'upscale'
    const direct = upscale && row.id === 'nano-banana-3'
    const image = availability(
      profile.imageField,
      profile.imageRequired || (upscale && endpoint === 'images')
    )
    const model: CanvasModel = {
      id: row.id,
      name: row.name,
      kind,
      provider: row.provider,
      docs: `/pricing/${encodeURIComponent(row.id)}`,
      endpoint,
      ratios: direct ? [] : (profile.ratios ?? []),
      resolutions: direct ? ['4K', '2K', '8K'] : (profile.resolutions ?? []),
      durations: profile.durations ?? [],
      image,
      video: availability(profile.videoField, profile.videoRequired),
      localImage: image !== 'none',
      promptSupported: !profile.noPrompt,
      promptRequired: !direct && !!profile.promptRequired,
      promptLimit: profile.promptLimit,
      referenceRequired: !!profile.referenceRequired,
      advancedRequired: profile.advancedRequired ?? [],
      advancedFields: direct
        ? ['image_urls', 'output_format']
        : (profile.advancedFields ?? []),
      imageField: profile.imageField,
      videoField: profile.videoField,
      resolutionField: profile.resolutionField ?? 'resolution',
    }
    if (row.id === preferred[kind]) models.unshift(model)
    else models.push(model)
  }
  return models
}
