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
import type { CanvasModel } from './catalog'

export type CanvasInput = {
  prompt: string
  image?: string
  video?: string
  ratio?: string
  resolution?: string
  duration?: number
  advanced?: string
}

type Params = Record<string, unknown>
const invalidOption = 'Check the selected model settings.'
const invalidAdvanced = 'Check the advanced parameters for this model.'
const invalidReference = 'Use a public HTTPS address for the reference.'
const invalidUpload = 'Choose a PNG, JPEG or WebP image up to 6 MiB.'
const missingPrompt = 'Enter a prompt for this model.'

const imageFields = new Set([
  'image_urls',
  'image_url',
  'first_frame_image',
  'last_frame_image',
  'mask_url',
  'markup_url',
  'reference_images',
  'keyframe_urls',
])

function checkReference(url: unknown, image: boolean) {
  if (typeof url !== 'string') throw new Error(invalidReference)
  if (image && url.startsWith('data:')) {
    const prefix = /^data:image\/(?:jpeg|png|webp);base64,/.exec(url)
    if (!prefix) throw new Error(invalidUpload)
    const bytes = url.slice(prefix[0].length)
    if (
      !bytes ||
      bytes.length > 8 * 1024 * 1024 ||
      bytes.length % 4 !== 0 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(bytes)
    ) {
      throw new Error(invalidUpload)
    }
    return
  }
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new Error(invalidReference)
  }
  if (
    parsed.protocol !== 'https:' ||
    parsed.username ||
    parsed.password ||
    !parsed.hostname.includes('.') ||
    /\s/.test(url)
  ) {
    throw new Error(invalidReference)
  }
}

function advancedFields(model: CanvasModel, raw?: string): Params {
  if (!raw?.trim()) return {}
  let value: unknown
  try {
    value = JSON.parse(raw, (key, item: unknown) => {
      if (['__proto__', 'prototype', 'constructor'].includes(key)) {
        throw new Error(invalidAdvanced)
      }
      return item
    })
  } catch {
    throw new Error('Advanced parameters must be a JSON object.')
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Advanced parameters must be a JSON object.')
  }
  for (const [key, entry] of Object.entries(value)) {
    if (!model.advancedFields.includes(key) || entry == null) {
      throw new Error(invalidAdvanced)
    }
    const image = imageFields.has(key)
    if (!image && !key.endsWith('_url') && !key.endsWith('_urls')) continue
    if (key.endsWith('_urls') || key === 'reference_images') {
      if (!Array.isArray(entry) || entry.length === 0) {
        throw new Error(invalidAdvanced)
      }
      for (const url of entry) checkReference(url, image)
    } else {
      checkReference(entry, image)
    }
  }
  return value as Params
}

function option<T extends string | number>(value: T | undefined, choices: T[]) {
  if (value === undefined || value === '') return choices[0]
  if (!choices.includes(value)) throw new Error(invalidOption)
  return value
}

function addReference(
  params: Params,
  field: string | undefined,
  input: string | undefined,
  image: boolean
) {
  const url = input?.trim()
  if (!url) return
  if (!field) throw new Error(invalidOption)
  checkReference(url, image)
  if (field.endsWith('_urls')) {
    const extras = params[field] as string[] | undefined
    params[field] = [url, ...(extras ?? [])]
  } else {
    if (field in params) throw new Error(invalidAdvanced)
    params[field] = url
  }
}

function checkRequired(model: CanvasModel, params: Params) {
  const image =
    (model.imageField && params[model.imageField]) ||
    params.first_frame_image ||
    params.reference_images
  const video = model.videoField && params[model.videoField]
  if (model.image === 'required' && !image) {
    throw new Error('Add a reference image.')
  }
  if (model.video === 'required' && !video) {
    throw new Error('Add a reference video.')
  }
  if (
    model.referenceRequired &&
    !image &&
    !video &&
    !params.kling_elements &&
    !params.file_url &&
    !params.link_url
  ) {
    throw new Error('Add a reference image or video.')
  }
  if (model.advancedRequired.some((field) => !params[field])) {
    throw new Error(invalidAdvanced)
  }
  if (
    !params.prompt &&
    !params.multi_prompt &&
    !image &&
    !video &&
    !params.file_url &&
    !params.link_url
  ) {
    throw new Error(missingPrompt)
  }
  if (params.mask_url && (params.markup_url || params.task || !image)) {
    throw new Error(invalidAdvanced)
  }
  if (params.markup_url && !image) throw new Error(invalidAdvanced)
  if (params.background === 'transparent' && params.output_format === 'jpeg') {
    throw new Error(invalidAdvanced)
  }
}

export function buildCanvasPayload(
  model: CanvasModel,
  input: CanvasInput
): Params {
  const params = advancedFields(model, input.advanced)
  params.model = model.id
  const prompt = input.prompt.trim()
  const resolution = option(input.resolution, model.resolutions)

  // Finishing a Seedance draft reuses the source task's content and duration.
  if (model.id === 'seedance-2.5-draft') {
    if (params.draft_task_id !== undefined) {
      if (
        typeof params.draft_task_id !== 'string' ||
        !/^[\w-]{1,255}$/.test(params.draft_task_id) ||
        prompt ||
        input.image ||
        input.video ||
        resolution === '480p' ||
        Object.keys(params).some(
          (k) =>
            !['model', 'draft_task_id', 'watermark', 'output_format'].includes(
              k
            )
        )
      ) {
        throw new Error(invalidAdvanced)
      }
      return { ...params, resolution }
    }
    if (resolution !== '480p') throw new Error(invalidAdvanced)
  }

  if (model.promptRequired && !prompt) throw new Error(missingPrompt)
  if (model.promptLimit && [...prompt].length > model.promptLimit) {
    throw new Error('Shorten the prompt for this model.')
  }
  if (prompt && !model.promptSupported) throw new Error(invalidOption)
  if (prompt) params.prompt = prompt

  const ratio = option(input.ratio, model.ratios)
  const duration = option(input.duration, model.durations)
  if (params.size === undefined) {
    if (ratio) params.aspect_ratio = ratio
    if (resolution) params[model.resolutionField] = resolution
  }
  if (duration) params.duration = duration
  if (model.id === 'nano-banana-3') {
    if (model.kind === 'upscale') params.task = 'upscale'
    else if (params.task !== undefined && params.task !== 'svg_layering') {
      throw new Error(invalidAdvanced)
    }
  }

  addReference(params, model.imageField, input.image, true)
  addReference(params, model.videoField, input.video, false)
  checkRequired(model, params)
  return params
}
