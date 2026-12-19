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
import i18next from 'i18next'
import { afterAll, beforeAll, expect, test } from 'vitest'

import { coverPrompt } from '@/features/canvas/cover-prompts'
import scenes from '@/features/canvas/cover-prompts.json'
import cards from '@/features/canvas/media-rates.json'
import zh from '@/i18n/locales/zh.json'

import { coverDraft } from '../lib/cover-draft'

// The gallery reuses translated prompts from the site's main dictionary.
beforeAll(() => {
  i18next.addResourceBundle('zhCN', 'translation', zh.translation)
})
afterAll(() => {
  i18next.removeResourceBundle('zhCN', 'translation')
})

test('the selected cover supplies an editable trial without media uploads or a details overlay', () => {
  const draft = coverDraft('gemini-omni-t2v', 'video', 'en', 'trial')
  expect(draft).toEqual({
    model: 'gemini-omni-t2v',
    kind: 'video',
    prompt: expect.stringMatching(/rider.*planet/i),
    details: false,
  })
  expect(coverDraft('gemini-omni-i2v', 'video', 'en')).toEqual({
    ...draft,
    model: 'gemini-omni-i2v',
    details: true,
  })
})

test('the active cover and language determine the scene, with motion for a video', () => {
  const whale = '/mk/v2/moon.webp'
  expect(coverPrompt(whale, 'video', 'zhCN')).toMatch(/鲸/)
  expect(coverPrompt(whale, 'video', 'en')).toMatch(/whale/i)
  expect(coverPrompt(whale, 'video', 'en')).not.toBe(
    coverPrompt(whale, 'image', 'en')
  )
  expect(coverPrompt('/mk/v2/maple.webp', 'image', 'zh-CN')).toMatch(/枫/)
  expect(coverPrompt('/mk/v2/missing.webp', 'image', 'en')).toBe('')
})

test('artwork has Chinese and English prompts for all catalog and preview covers', () => {
  for (const card of cards) expect(Object.hasOwn(scenes, card.cover)).toBe(true)
  for (const path of Object.keys(scenes)) {
    for (const kind of ['image', 'video', 'upscale'] as const) {
      const zh = coverPrompt(path, kind, 'zhCN')
      const en = coverPrompt(path, kind, 'en')
      expect(zh, path).toMatch(/[一-龥]/u)
      expect(en, path).toMatch(/[a-z]/i)
      expect(zh, path).not.toBe(en)
    }
  }
})

test('the canvas keeps the chosen operation and omits text for media-only tools', () => {
  expect(coverDraft('nano-banana-3', 'upscale', 'en', 'trial')).toMatchObject({
    model: 'nano-banana-3',
    kind: 'upscale',
    prompt: expect.stringMatching(/Preserve/),
  })
  for (const model of ['motion-control-m1', 'minimax-h3-max-lip-sync']) {
    expect(coverDraft(model, 'video', 'en', 'trial')).toEqual({
      model,
      kind: 'video',
      details: false,
    })
  }
})
