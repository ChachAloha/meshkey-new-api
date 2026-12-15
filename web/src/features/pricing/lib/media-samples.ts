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
import type { CanvasDraft } from '@/features/studio/canvas-draft'

import type { PricingModel } from '../types'
import { parseTags } from './filters'

// The server advertises the plugin's native API alongside generic compatibility paths.
export function mediaEndpoint(model: PricingModel): string | undefined {
  const types = model.supported_endpoint_types
  if (types?.includes('APIPod Images')) return '/apipod/v1/images'
  if (types?.includes('APIPod Videos')) return '/apipod/v1/videos'
}

export function canvasDraftForModel(model: PricingModel): CanvasDraft | null {
  const endpoint = mediaEndpoint(model)
  if (!endpoint || !model.model_name) return null
  const draft: CanvasDraft = {
    model: model.model_name,
    kind: endpoint.endsWith('/videos') ? 'video' : 'image',
  }
  if (parseTags(model.tags).includes('超分辨率')) draft.kind = 'upscale'
  return draft
}

export function sampleBody(
  model: PricingModel,
  base: string
): string | undefined {
  const id = model.model_name
  if (id === 'nano-banana-3') {
    return JSON.stringify(
      {
        model: id,
        task: 'upscale',
        resolution: '4K',
        image_urls: [`${base}/mk/v1/fox.webp`],
      },
      null,
      2
    )
  }
  const tags = parseTags(model.tags)
  if (!tags.includes('文生图') && !tags.includes('文生视频')) return
  const prompt = 'A silver sports car racing through a neon city in the rain.'
  return JSON.stringify({ model: id, prompt }, null, 2)
}

// Editing, reference and extension models accept different inputs.
// Supply those in a file rather than guessing the names of the required fields.
export function mediaSample(
  lang: 'curl' | 'python' | 'javascript' | 'typescript',
  url: string,
  id: string,
  status: boolean,
  body?: string
): string {
  const quotedId = JSON.stringify(id)
  if (lang === 'curl') {
    const command = [
      `curl --fail-with-body "${url}${status ? '$TASK_ID' : ''}"`,
      '  -H "Authorization: Bearer $MESHKEY_API_KEY"',
    ]
    if (!status) {
      command.push('  -H "Content-Type: application/json"')
      if (body) command.push(`  -d '${body.replaceAll("'", "'\\''")}'`)
      else {
        const safeId = id.replaceAll("'", "'\\''")
        command.unshift(
          `payload=$(jq --arg model '${safeId}' '.model = $model' params.json) &&`
        )
        command.push('  -d "$payload"')
      }
    }
    return command.join(` ${String.fromCharCode(92, 10)}`)
  }
  if (lang === 'python') {
    const lines = ['import os', 'import requests']
    if (!status && !body) lines.push('import json')
    lines.push(
      '',
      'headers = {"Authorization": "Bearer " + os.environ["MESHKEY_API_KEY"]}'
    )
    if (status) {
      lines.push(
        `response = requests.get("${url}" + os.environ["TASK_ID"], headers=headers)`
      )
    } else {
      if (body) lines.push(`payload = ${body}`)
      else {
        lines.push(
          'with open("params.json", encoding="utf-8") as f:',
          '    payload = json.load(f)',
          `payload["model"] = ${quotedId}`
        )
      }
      lines.push(
        `response = requests.post("${url}", headers=headers, json=payload)`
      )
    }
    lines.push('response.raise_for_status()', 'print(response.json())')
    return lines.join('\n')
  }
  const lines: string[] = []
  if (!status && !body) {
    lines.push(
      "import { readFileSync } from 'node:fs'",
      "const params = JSON.parse(readFileSync('params.json', 'utf8'))"
    )
  }
  const target = JSON.stringify(url) + (status ? ' + process.env.TASK_ID' : '')
  lines.push(
    `const response = await fetch(${target}, {`,
    `  method: '${status ? 'GET' : 'POST'}',`,
    '  headers: {',
    "    Authorization: 'Bearer ' + process.env.MESHKEY_API_KEY,",
    "    'Content-Type': 'application/json',",
    '  },'
  )
  if (!status) {
    lines.push(
      `  body: JSON.stringify(${body ?? `{ ...params, model: ${quotedId} }`}),`
    )
  }
  lines.push(
    '})',
    'if (!response.ok) throw new Error(await response.text())',
    'console.log(await response.json())'
  )
  return lines.join('\n')
}
