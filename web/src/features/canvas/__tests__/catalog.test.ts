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

import { canvasModels } from '../catalog'
import data from '../models.json'

const ids = data.models.map(({ id }) => id)

test('shows only enabled media in the user group, with no fallback for empty access', () => {
  const allowed = [
    'veo3-1-fast',
    'gpt-image-2',
    'gpt-image-2',
    'chat',
    'unknown',
  ]
  expect(canvasModels(allowed, 'image').map((m) => m.id)).toEqual([
    'gpt-image-2',
  ])
  expect(canvasModels(allowed, 'video').map((m) => m.id)).toEqual([
    'veo3-1-fast',
  ])
  expect(canvasModels(allowed, 'upscale')).toEqual([])
  expect(canvasModels([], 'image')).toEqual([])
  expect(canvasModels(['gpt-image-2'], 'video')).toEqual([])
})

test('assigns every catalog id to exactly one media endpoint and has valid defaults', () => {
  const images = canvasModels(ids, 'image')
  const video = canvasModels(ids, 'video')
  const upscale = canvasModels(ids, 'upscale')
  expect([...images, ...video].map((m) => m.id).sort()).toEqual([...ids].sort())
  expect(new Set(ids).size).toBe(ids.length)
  expect(images[0].id).toBe('gpt-image-2')
  expect(video[0].id).toBe('veo3-1-fast')
  expect(upscale[0].id).toBe('nano-banana-3')
  for (const m of [...images, ...video, ...upscale]) {
    expect(m.docs).toMatch(/^https:\/\/www\.apipod\.ai\/(docs\/zh-CN|models)\//)
    expect(m.durations.every((v) => Number.isInteger(v) && v > 0)).toBe(true)
    expect(
      m.ratios.every((v) => /^(?:[1-9]\d*:[1-9]\d*|auto|adaptive)$/.test(v))
    ).toBe(true)
    expect(m.advancedFields).not.toEqual(expect.arrayContaining(['model']))
    expect(m.advancedRequired.every((f) => m.advancedFields.includes(f))).toBe(
      true
    )
    expect(m.localImage).toBe(m.image !== 'none')
  }
})

test('exposes direct super-resolution separately from ordinary Nano Banana 3 requests', () => {
  const enabled = ['nano-banana-3']
  expect(canvasModels(enabled, 'upscale')[0]).toMatchObject({
    image: 'required',
    promptRequired: false,
    resolutions: ['4K', '2K', '8K'],
    ratios: [],
  })
  expect(canvasModels(enabled, 'image')[0]).toMatchObject({
    image: 'optional',
    promptRequired: true,
    resolutions: ['1K', '2K', '4K', '8K'],
  })
})

test('distinguishes special media requirements and models with no prompt', () => {
  const variants = canvasModels(ids, 'video')
  const get = (id: string) => variants.find((m) => m.id === id)
  expect(get('heygen-avatar-6-i2v')).toMatchObject({
    advancedRequired: ['audio_urls'],
    image: 'required',
  })
  expect(get('motion-control-m1')).toMatchObject({
    promptSupported: false,
    video: 'required',
    image: 'required',
  })
  expect(get('seedance-2.0-r2v')?.referenceRequired).toBe(true)
  expect(get('seedance-2.0-t2v')?.image).toBe('none')
})
