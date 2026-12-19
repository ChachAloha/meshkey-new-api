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
import { existsSync } from 'node:fs'

import { expect, test } from 'vitest'

import { canvasModels } from '../catalog'
import { modelExamples } from '../examples'
import data from '../models.json'
import { buildCanvasPayload } from '../payload'

const ids = data.models.map(({ id }) => id)
const variants = [
  ...canvasModels(ids, 'image'),
  ...canvasModels(ids, 'video'),
  ...canvasModels(ids, 'upscale'),
]

test('every prompt-capable variant has examples that work with its required inputs', () => {
  const covers = new Set<string>()
  for (const model of variants) {
    const examples = modelExamples(model)
    if (!model.promptSupported) {
      expect(examples, model.id).toEqual([])
      continue
    }

    expect([2, 3]).toContain(examples.length)
    expect(new Set(examples.map((item) => item.cover)).size).toBe(
      examples.length
    )
    for (const { title, prompt, cover } of examples) {
      expect(title.trim()).not.toBe('')
      expect(prompt.trim()).not.toBe('')
      covers.add(cover)
      const payload = buildCanvasPayload(model, {
        prompt,
        image:
          model.image === 'required' || model.referenceRequired
            ? 'https://example.com/reference.webp'
            : undefined,
        video:
          model.video === 'required'
            ? 'https://example.com/source.mp4'
            : undefined,
        advanced: model.advancedRequired.includes('audio_urls')
          ? JSON.stringify({ audio_urls: ['https://example.com/audio.mp3'] })
          : undefined,
      })
      expect(payload.prompt, model.id).toBe(prompt)
    }
  }
  for (const cover of covers) {
    expect(cover).toMatch(/^\/mk\/v[12]\/[a-z-]+\.webp$/)
    expect(existsSync(`public${cover}`), cover).toBe(true)
  }
})

test.each([
  ['image', 'seedream-5.5-layer', /layers/],
  ['image', 'seedream-5.0-flash-edit', /photo/],
  ['video', 'gemini-omni-flash-1.1-extend', /final frame/],
  ['video', 'gemini-omni-flash-1.1-i2v', /supplied image/],
  ['video', 'gemini-omni-flash-1.1-r2v', /reference/],
  ['video', 'heygen-avatar-6-v2v', /audio/],
  ['video', 'genjutsu-1.0-object-swap', /Replace/],
  ['video', 'genjutsu-1.0-motion-transfer', /Transfer/],
  ['upscale', 'nano-banana-3', /upscale/],
  ['upscale', 'seedance-2.5-flash-lite-edit', /camera path/],
] as const)('adapts the %s example to %s', (kind, id, pattern) => {
  const [model] = canvasModels([id], kind)
  expect(modelExamples(model)[0].prompt).toMatch(pattern)
})
