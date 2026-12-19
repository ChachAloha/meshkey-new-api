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
import { readFileSync } from 'node:fs'

import i18n from 'i18next'
import { afterEach, expect, test } from 'vitest'

import { formatGenerationQuota } from '@/features/subscriptions/credit-amount'
import {
  DEFAULT_CURRENCY_CONFIG,
  useSystemConfigStore,
} from '@/stores/system-config-store'

import { familyRate, mediaInfo, mediaRate } from '../media'
import cards from '../media-rates.json'
import data from '../models.json'

afterEach(async () => {
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  await i18n.changeLanguage('en')
})

test('covers exactly the full canvas catalog including restricted variants', () => {
  const ids = cards.flatMap(({ rates }) => Object.keys(rates))
  expect(ids.sort()).toEqual(data.models.map(({ id }) => id).sort())
  expect(new Set(cards.map(({ family }) => family)).size).toBe(cards.length)
  expect(new Set(cards.slice(0, 15).map(({ cover }) => cover)).size).toBe(15)
  for (const id of ids) {
    expect(mediaInfo(id)?.cover).toMatch(/^\/mk\/v[12]\/[a-z]+\.webp$/)
    expect(mediaRate(id)).toMatch(/\d.*credits\//)
  }
  expect(JSON.stringify(cards)).not.toMatch(/apipod|https?:|reserve_usd/i)
  expect(mediaInfo('unknown')).toBeUndefined()
  expect(mediaRate('unknown')).toBe('')
  expect(familyRate(['unknown'])).toBe('')
})

test('groups workflows but preserves release, tier and access boundaries', () => {
  const omni = mediaInfo('gemini-omni-extend')
  expect(omni).toMatchObject({
    family: 'gemini-omni',
    kind: 'video',
    title: 'Gemini Omni',
    provider: 'Google',
  })
  expect(mediaInfo('gemini-omni-i2v')).toBe(omni)
  expect(mediaInfo('gemini-omni-t2v')).toBe(omni)
  expect(mediaInfo('gemini-omni-flash-1.1-i2v')?.family).toBe(
    'gemini-omni-flash-1.1'
  )
  expect(mediaInfo('gemini-omni-flash-1.2-lite-i2v')?.family).toBe(
    'gemini-omni-flash-1.2-lite'
  )
  expect(mediaInfo('seedream-5.5-edit')?.family).toBe('seedream-5.5')
  expect(mediaInfo('seedream-5.5-spicy-edit')?.family).toBe(
    'seedream-5.5-spicy'
  )
})

test('uses actual catalog units and starting prices, not the reservation amount', () => {
  expect(mediaRate('gemini-omni-extend', 1, 10)).toBe('250 credits/request')
  expect(mediaRate('gemini-omni-flash-1.1-extend')).toBe(
    'From 800 credits/request'
  )
  expect(mediaRate('gemini-omni-flash-1.1-i2v')).toBe('From 60 credits/s')
  expect(mediaRate('gemini-omni-flash-1.1-i2v', 1, 10)).toBe(
    'From 600 credits · 60 credits/s'
  )
  expect(mediaRate('seedream-5.5-edit')).toBe('From 8 credits/image')
  expect(mediaRate('seedream-5.5-layer')).toBe('From 20 credits/layer')
  expect(mediaRate('gpt-image-2')).toBe('In 4 · Out 24 credits/1K tokens')
  expect(mediaRate('seedance-2.5-flash-r2v')).toBe('From 40.2 credits/s')
  expect(mediaRate('happywan-lite')).toBe('From 30 credits/s')
  expect(mediaRate('happywan-lite', 1, 5, '720P')).toBe(
    '300 credits · 60 credits/s'
  )
})

test('shows distinct minimums per unit and only for the supplied workflow IDs', () => {
  const ids = ['gemini-omni-flash-1.1-extend', 'gemini-omni-flash-1.1-i2v']
  expect(familyRate(ids)).toBe('From 800 credits/request · From 60 credits/s')
  expect(familyRate([...ids, 'gemini-omni-flash-1.1-r2v'])).toBe(
    'From 800 credits/request · From 36 credits/s'
  )
  expect(familyRate(['gemini-omni-t2v', 'gemini-omni-i2v'])).toBe(
    '250 credits/request'
  )
  expect(familyRate(['veo3-1-fast-4k', 'veo3-1-lite-4k'])).toBe(
    'From 400 credits/request'
  )
})

test('uses the custom conversion and group multiplier exactly once, including zero', () => {
  useSystemConfigStore.getState().setConfig({
    currency: {
      ...DEFAULT_CURRENCY_CONFIG,
      quotaDisplayType: 'CUSTOM',
      customCurrencySymbol: '积分',
      customCurrencyExchangeRate: 2000,
    },
  })
  expect(formatGenerationQuota(6250)).toBe('积分 25')
  expect(mediaRate('gpt-image-2-1k', 1.25)).toBe('25 credits/request')
  expect(mediaRate('gemini-omni-flash-1.1-i2v', 0)).toBe('0 credits/s')
  expect(mediaRate('gpt-image-2-1k', Number.NaN)).toBe('')
})

test.each([
  ['en', 'en', 'From 40.2 credits/s'],
  ['zhCN', 'zh', '40.2 积分/秒起'],
  ['zhTW', 'zh-TW', '40.2 點/秒起'],
  ['ja', 'ja', '40.2 ポイント/秒〜'],
  ['ru', 'ru', 'От 40,2 кр./с'],
  ['vi', 'vi', 'Từ 40,2 điểm/giây'],
  ['fr', 'fr', 'Dès 40,2 crédits/s'],
  ['not_a_locale', 'en', 'From 40.2 credits/s'],
])(
  'formats fractional starting prices in %s',
  async (locale, file, expected) => {
    const messages = JSON.parse(
      readFileSync(`src/i18n/locales/${file}.json`, 'utf8')
    )
    i18n.addResourceBundle(locale, 'translation', messages.translation)
    await i18n.changeLanguage(locale)
    expect(mediaRate('seedance-2.5-flash-r2v')).toBe(expected)
    expect(formatGenerationQuota(20100)).toBe(
      messages.translation['{{value}} credits'].replace(
        '{{value}}',
        expected.match(/40[.,]2/)?.[0]
      )
    )
  }
)
