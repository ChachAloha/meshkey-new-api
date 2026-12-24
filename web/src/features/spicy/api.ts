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
import { mediaInfo } from '@/features/canvas/media'
import { VIDEO_MODES } from '@/features/pricing/constants'
import type { PricingModel } from '@/features/pricing/types'

export function selectCollection(models: PricingModel[], group: string) {
  const collection: PricingModel[] = []
  for (const model of models) {
    const id = model.model_name
    const info = mediaInfo(id)
    if (!info?.restricted || !Array.isArray(model.enable_groups)) continue
    if (!model.enable_groups.includes(group)) continue
    // Some rows only have a broad media tag. Match each action to its API ID.
    const tags =
      info.kind === 'image'
        ? ['图像', id.includes('-edit') ? '图生图' : '文生图']
        : ['视频', VIDEO_MODES.find(([, suffix]) => id.endsWith(suffix))?.[0]]
    collection.push({
      ...model,
      tags: tags.filter(Boolean).join(','),
      vendor_name: model.vendor_name || info.provider,
    })
  }
  return collection
}
