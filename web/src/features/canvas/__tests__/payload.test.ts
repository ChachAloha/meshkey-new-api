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
import { expect, test } from 'vitest'

import { canvasModels, type CanvasKind } from '../catalog'
import data from '../models.json'
import { buildCanvasPayload } from '../payload'

const model = (id: string, kind: CanvasKind = 'image') =>
  canvasModels([id], kind)[0]
const image = 'https://cdn.example.com/first.jpg'
const video = 'https://cdn.example.com/clip.mp4'
const prompt = 'A coastal sunrise'
const local =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4//8/AwAI/AL+kdCeJwAAAABJRU5ErkJggg=='

test('builds a normal GPT Image task with additional image references and quality', () => {
  const last = 'https://cdn.example.com/last.jpg'
  expect(
    buildCanvasPayload(model('gpt-image-2'), {
      prompt: `  ${prompt}`,
      image,
      ratio: '16:9',
      resolution: '2K',
      advanced: JSON.stringify({ quality: 'high', image_urls: [last] }),
    })
  ).toEqual({
    model: 'gpt-image-2',
    prompt,
    image_urls: [image, last],
    quality: 'high',
    aspect_ratio: '16:9',
    resolution: '2K',
  })
})

test('passes only image inputs and upscale options to the dedicated Nano Banana task', () => {
  const nano = model('nano-banana-3', 'upscale')
  expect(buildCanvasPayload(nano, { prompt: '', image: local })).toEqual({
    model: 'nano-banana-3',
    image_urls: [local],
    task: 'upscale',
    resolution: '4K',
  })
  expect(() => buildCanvasPayload(nano, { prompt })).toThrow(
    'Add a reference image.'
  )
  expect(() =>
    buildCanvasPayload(nano, { prompt, image, resolution: '1K' })
  ).toThrow()
  expect(() =>
    buildCanvasPayload(model('nano-banana-3'), { prompt: '', image })
  ).toThrow()
})

test('maps output tiers to the model-specific field', () => {
  expect(
    buildCanvasPayload(model('nano-banana-2'), { prompt, resolution: '2K' })
  ).toMatchObject({ quality: '2K' })
  expect(
    buildCanvasPayload(model('wan2.7-image'), { prompt, resolution: '1K' })
  ).toMatchObject({ size: '1K' })
  expect(
    buildCanvasPayload(model('qwen-image-2.1-pro'), {
      prompt,
      advanced: '{"size":"1024*1024"}',
    })
  ).toEqual({ model: 'qwen-image-2.1-pro', prompt, size: '1024*1024' })
})

test('honors video frame slots, API defaults, and duration constraints', () => {
  expect(
    buildCanvasPayload(model('veo3-1-fast', 'video'), { prompt, image })
  ).toEqual({
    model: 'veo3-1-fast',
    prompt,
    image_urls: [image],
    aspect_ratio: '16:9',
    resolution: '720p',
  })
  expect(
    buildCanvasPayload(model('minimax-h3-i2v', 'video'), {
      prompt,
      image,
      duration: 5,
    })
  ).toMatchObject({ first_frame_image: image, duration: 5 })
  const seedance = model('seedance-2.0-i2v', 'video')
  expect(
    buildCanvasPayload(seedance, {
      prompt,
      image,
      duration: 6,
      advanced: '{"generate_audio":true}',
    })
  ).toMatchObject({ image_urls: [image], duration: 6, generate_audio: true })
  expect(() =>
    buildCanvasPayload(seedance, { prompt, image, duration: 999 })
  ).toThrow()
  expect(() => buildCanvasPayload(seedance, { prompt })).toThrow()
  expect(() =>
    buildCanvasPayload(model('seedance-2.0-t2v', 'video'), { prompt, image })
  ).toThrow()
})

test('preserves provider-specific editing fields and requires media', () => {
  const edit = model('motion-control-m1', 'video')
  expect(buildCanvasPayload(edit, { prompt: '', image, video })).toMatchObject({
    image_url: image,
    video_url: video,
  })
  expect(() => buildCanvasPayload(edit, { prompt: '', image })).toThrow(
    'Add a reference video.'
  )
  const r2v = model('seedance-2.0-r2v', 'video')
  expect(() => buildCanvasPayload(r2v, { prompt })).toThrow(
    'Add a reference image or video.'
  )
  expect(buildCanvasPayload(r2v, { prompt, video }).video_urls).toEqual([video])
})

test('keeps completed draft promotion separate from a new Seedance draft', () => {
  const draft = model('seedance-2.5-draft', 'video')
  expect(
    buildCanvasPayload(draft, {
      prompt: '',
      resolution: '1080p',
      advanced: '{"draft_task_id":"task_123"}',
    })
  ).toEqual({
    model: draft.id,
    resolution: '1080p',
    draft_task_id: 'task_123',
  })
  expect(() =>
    buildCanvasPayload(draft, { prompt, resolution: '1080p' })
  ).toThrow()
  expect(buildCanvasPayload(draft, { prompt }).resolution).toEqual('480p')
})

test.each([
  '{}x',
  'true',
  '[]',
  'null',
  '{"model":"unsupported"}',
  '{"callback_url":"https://example.com/cb"}',
  '{"__proto__":{"x":true}}',
  '{"moderation":"bad"}',
  '{"metadata":{"model":"abc"}}',
  '{"resolution":"8K"}',
  '{"image_urls":123}',
  '{"image_urls":["javascript:x"]}',
])('rejects invalid custom input %s', (advanced) => {
  expect(() =>
    buildCanvasPayload(model('gpt-image-2'), { prompt, advanced })
  ).toThrow()
})

test.each([
  'blob:local',
  'data:image/svg+xml;base64,AAAA',
  'https://a:b@example.com/private',
  'not-a-url',
  'http://example.com/file.jpg',
])('rejects unsupported reference %s', (value) => {
  expect(() =>
    buildCanvasPayload(model('gpt-image-2'), { prompt, image: value })
  ).toThrow()
})

test('constructs a native request for every allowed model and mode', () => {
  const allowed = data.models.map((m) => m.id)
  for (const kind of ['image', 'video', 'upscale'] as const) {
    for (const m of canvasModels(allowed, kind)) {
      const params = buildCanvasPayload(m, {
        prompt: m.promptSupported ? prompt : '',
        image:
          m.image === 'required' || m.referenceRequired ? image : undefined,
        video: m.video === 'required' ? video : undefined,
        advanced: m.advancedRequired.includes('audio_urls')
          ? '{"audio_urls":["https://cdn.example.com/track.mp3"]}'
          : undefined,
      })
      expect(params.model).toBe(m.id)
      if (m.kind === 'upscale' && m.endpoint === 'videos') {
        expect(params.task).toBeUndefined()
      }
    }
  }
})
