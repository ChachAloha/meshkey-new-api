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
import { canvasModels, type CanvasKind } from '@/features/canvas/catalog'
import { coverPrompt } from '@/features/canvas/cover-prompts'
import { mediaInfo } from '@/features/canvas/media'
import type { CanvasDraft } from '@/features/studio/canvas-draft'

// Use the exact visible variant, including when a search or operation narrows a family.
// The canvas checks the signed-in user's allowed model IDs before enabling generation.
export function coverDraft(
  model: string,
  kind: CanvasKind,
  language: string,
  action?: 'trial'
): CanvasDraft {
  const [profile] = canvasModels([model], kind)
  const cover = mediaInfo(model)?.cover
  const draft: CanvasDraft = { model, kind, details: action !== 'trial' }
  if (cover && profile?.promptSupported) {
    draft.prompt = coverPrompt(cover, kind, language)
  }
  return draft
}
