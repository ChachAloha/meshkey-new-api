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
import { afterEach, expect, test, vi } from 'vitest'

import {
  imageData,
  loadBoard,
  loadLocalDraft,
  mediaNode,
  saveBoard,
  saveLocalDraft,
  type CardInfo,
} from '../project'

const item: CardInfo = {
  id: 'task-12',
  model: 'gpt-image-2',
  kind: 'image',
  position: { x: 0, y: 0 },
}

afterEach(() => localStorage.clear())

const draft = {
  kind: 'video' as const,
  model: 'gemini-omni-flash-1.1-t2v',
  prompt: 'A sunrise',
  ratio: '9:16',
  resolution: '1080p',
  duration: 4,
}

test('keeps one explicit local draft per account without reference media, task IDs or advanced settings', () => {
  const input = {
    ...draft,
    image: 'data:image/png;base64,AAAA',
    video: 'https://example.test/reference?signature=private',
    parent: 'ref-123',
    advanced: '{"file_url":"https://example.test/secret"}',
  }
  saveLocalDraft(8, input)
  const raw = localStorage.getItem(localStorage.key(0) ?? 'missing')
  expect(JSON.parse(raw ?? 'null')).toEqual(draft)
  expect(loadLocalDraft(9)).toBeNull()
  saveLocalDraft(9, { kind: 'image', prompt: 'Flowers' })
  saveLocalDraft(8, { ...draft, prompt: 'A sunset' })
  expect(loadLocalDraft(8)).toEqual({ ...draft, prompt: 'A sunset' })
  saveLocalDraft(8, null)
  expect(loadLocalDraft(8)).toBeNull()
  expect(loadLocalDraft(9)).toEqual({ kind: 'image', prompt: 'Flowers' })
})

test.each([
  '  ',
  'Sky https://example.test/media?signature=private',
  'data:image/png;base64,AAAA',
  'photo blob:https://example.test/media',
  'x'.repeat(50001),
])(
  'rejects unusable prompts without overwriting the saved draft (case %#)',
  (prompt) => {
    saveLocalDraft(8, draft)
    expect(saveLocalDraft(8, { ...draft, prompt })).toBe(false)
    expect(loadLocalDraft(8)).toEqual(draft)
  }
)

test.each([
  'broken',
  JSON.stringify({ ...draft, duration: 1000 }),
  JSON.stringify({ ...draft, ratio: 'https://example.test' }),
  JSON.stringify({ ...draft, resolution: 'unknown' }),
  JSON.stringify({ ...draft, model: 'https://example.test' }),
])(
  'marks damaged drafts and invalid model settings as unusable (case %#)',
  (raw) => {
    saveLocalDraft(8, draft)
    localStorage.setItem(localStorage.key(0) ?? 'missing', raw)
    expect(loadLocalDraft(8)).toBe('damaged')
  }
)

test('keeps the original draft when device storage fails during a write', () => {
  saveLocalDraft(8, draft)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('full')
  })
  expect(saveLocalDraft(8, { ...draft, prompt: 'Rain' })).toBe(false)
  expect(loadLocalDraft(8)).toEqual(draft)
})

test('restores dragged positions per account without persisting reference data or prompt text', () => {
  const reference = mediaNode({
    ...item,
    id: 'ref-4',
    source: 'data:image/png;base64,AAAA',
  })
  const task = mediaNode({
    ...item,
    parent: reference.id,
    prompt: 'My private prompt',
    settings: {
      advanced:
        '{"image_urls":["https://example.test/input?signature=private"]}',
    },
  })
  task.position = { x: 60, y: -80 }
  saveBoard(8, [reference, task])
  expect(loadBoard(8)).toEqual([
    mediaNode({ ...item, parent: reference.id, position: task.position }),
  ])
  expect(loadBoard(9)).toEqual([])
  const saved = localStorage.getItem(localStorage.key(0) ?? 'missing')
  expect(saved).not.toMatch(/private|data:image|signature/)
})

test('keeps up to 36 recent tasks and copes with corrupt or unavailable storage', () => {
  saveBoard(
    8,
    Array.from({ length: 40 }, (_, i) => mediaNode({ ...item, id: String(i) }))
  )
  expect(loadBoard(8)).toHaveLength(36)
  expect(loadBoard(8)[0].id).toBe('4')
  localStorage.setItem(localStorage.key(0) ?? 'missing', 'broken')
  expect(loadBoard(8)).toEqual([])
  vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
    throw new Error('full')
  })
  expect(() => saveBoard(8, [mediaNode(item)])).not.toThrow()
  expect(() =>
    saveBoard(8, [mediaNode({ ...item, id: 'invalid id' })])
  ).not.toThrow()
})

test('rejects unsupported and oversized files before uploading', async () => {
  await expect(
    imageData(new File(['text'], 'x.svg', { type: 'image/svg+xml' }))
  ).rejects.toThrow('invalid_image')
  await expect(
    imageData(
      new File([new Uint8Array(6 * 1024 * 1024 + 1)], 'big.jpg', {
        type: 'image/jpeg',
      })
    )
  ).rejects.toThrow('invalid_image')
  await expect(
    imageData(new File(['abc'], 'photo.webp', { type: 'image/webp' }))
  ).resolves.toBe('data:image/webp;base64,YWJj')
})
