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
import i18n from 'i18next'

import { studioContent } from '@/features/studio/media'
import { convertDetectedLanguage } from '@/i18n/languages'

import type { CanvasKind } from './catalog'
import scenes from './cover-prompts.json'

type LocalizedText = { en: string; zh: string }
type Scene = LocalizedText & { motion?: LocalizedText }

// Use the artwork path, not a model ID. A family can have a different image
// in each catalog, and one image can illustrate several media operations.
const byCover: Record<string, Scene> = scenes

export function coverPrompt(
  cover: string,
  kind: CanvasKind,
  language: string
): string {
  const path = cover.split(/[?#]/, 1)[0].replace(/-sm\.webp$/, '.webp')
  if (!Object.hasOwn(byCover, path)) return ''
  const scene = byCover[path]
  const locale = convertDetectedLanguage(language)
  const lang = locale.startsWith('zh') ? 'zh' : 'en'

  if (kind === 'upscale') {
    return lang === 'zh'
      ? `${scene.zh}增强原始素材的细节和边缘清晰度，保留原有构图与色彩，避免过度锐化。`
      : `${scene.en} Enhance fine detail in the source without sharpening halos. Preserve the original composition and colors.`
  }

  // Keep gallery and model trials in sync when they use the same medium.
  if (path.startsWith('/mk/v1/') && i18n.isInitialized) {
    const { slides, gallery } = studioContent(i18n.getFixedT(locale))
    const work = [...slides, ...gallery].find(
      (item) => item.kind === kind && `/mk/v1/${item.id}.webp` === path
    )
    if (work?.prompt) return work.prompt
  }

  if (kind === 'video' && scene.motion) {
    return scene[lang] + (lang === 'zh' ? '' : ' ') + scene.motion[lang]
  }
  return scene[lang]
}
