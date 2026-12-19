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
import { describe, it, expect } from 'vitest'

import {
  canvasDraftForModel,
  mediaEndpoint,
  mediaSample,
  sampleBody,
} from '../lib/media-samples'
import type { PricingModel } from '../types'

const video: PricingModel = {
  id: 1,
  model_name: 'veo3-1-fast',
  quota_type: 0,
  completion_ratio: 1,
  model_ratio: 1,
  enable_groups: ['default'],
  tags: '视频,文生视频,图生视频',
  supported_endpoint_types: ['openai', 'MeshKey Videos', 'openai-video'],
}
const base = 'https://meshkey.ai'
describe('Canvas model handoff', () => {
  it('chooses media and upscaling modes by supported endpoint and capabilities', () => {
    expect(canvasDraftForModel(video)).toEqual({
      model: video.model_name,
      kind: 'video',
    })
    const image = {
      ...video,
      model_name: 'gpt-image-2',
      supported_endpoint_types: ['MeshKey Images'],
    }
    expect(canvasDraftForModel(image)).toEqual({
      model: 'gpt-image-2',
      kind: 'image',
    })
    expect(
      canvasDraftForModel({
        ...image,
        model_name: 'nano-banana-3',
        tags: '图像,超分辨率',
      })
    ).toEqual({ model: 'nano-banana-3', kind: 'upscale' })
  })
  it('omits the canvas action for unrelated endpoints', () => {
    expect(
      canvasDraftForModel({ ...video, supported_endpoint_types: ['openai'] })
    ).toBeNull()
  })
})

describe('Media API examples', () => {
  it('selects public MeshKey routes for media models with multiple endpoints', () => {
    expect(mediaEndpoint(video)).toBe('/meshkey/v1/videos')
    expect(
      mediaEndpoint({ ...video, supported_endpoint_types: ['MeshKey Images'] })
    ).toBe('/meshkey/v1/images')
    expect(
      mediaEndpoint({ ...video, supported_endpoint_types: ['openai'] })
    ).toBeUndefined()
  })
  it('provides a public input image for Nano Banana upscaling', () => {
    const body = sampleBody({ ...video, model_name: 'nano-banana-3' }, base)
    expect(JSON.parse(body ?? 'null')).toMatchObject({
      resolution: '4K',
      task: 'upscale',
      image_urls: ['https://meshkey.ai/mk/v1/fox.webp'],
    })
  })
  it.each(['curl', 'python', 'javascript', 'typescript'] as const)(
    'uses %s environment variables, preserving separate submit and status operations',
    (lang) => {
      const url = base + mediaEndpoint(video)
      const submit = mediaSample(
        lang,
        `${url}/generations`,
        video.model_name,
        false,
        sampleBody(video, base)
      )
      expect(submit).toContain(
        'https://meshkey.ai/meshkey/v1/videos/generations'
      )
      expect(submit).toContain('MESHKEY_API_KEY')
      expect(submit).toContain('prompt')
      expect(submit).not.toContain('messages')
      const status = mediaSample(
        lang,
        `${url}/status/`,
        video.model_name,
        true,
        undefined
      )
      expect(status).toContain('https://meshkey.ai/meshkey/v1/videos/status/')
      expect(status).toContain('TASK_ID')
      expect(status).not.toContain('params.json')
      expect(status).not.toContain('POST')
      const editBody = sampleBody({ ...video, tags: '视频编辑' }, base)
      expect(editBody).toBeUndefined()
      expect(
        mediaSample(lang, `${url}/generations`, 'edit-model', false, editBody)
      ).toContain('params.json')
    }
  )
})
