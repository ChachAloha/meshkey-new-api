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

import { mediaPriceExpression } from '@/features/model-pricing/media-multiplier'
import { formatGenerationQuota } from '@/features/subscriptions/credit-amount'
import {
  DEFAULT_CURRENCY_CONFIG,
  useSystemConfigStore,
} from '@/stores/system-config-store'

import { familyRate, mediaInfo, mediaRate } from '../media'
import cards from '../media-rates.json'
import data from '../models.json'

function preset(model_name: string) {
  return {
    model_name,
    billing_mode: 'tiered_expr' as const,
    billing_expr: mediaPriceExpression(model_name),
  }
}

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
    expect(mediaRate(preset(id))).toMatch(/\d.*credits\//)
  }
  expect(JSON.stringify(cards)).not.toMatch(/apipod|https?:|reserve_usd/i)
  expect(mediaInfo('seedance-2.5-spicy-t2v')?.restricted).toBe(true)
  expect(mediaInfo('seedance-2.5-t2v')?.restricted).toBeFalsy()
  expect(mediaInfo('unknown')).toBeUndefined()
  expect(mediaRate(undefined)).toBe('')
  expect(mediaRate({ model_name: 'seedance-2.5-t2v' })).toBe('')
  expect(mediaRate(preset('unknown'))).toBe('')
  expect(familyRate(['unknown'].map(preset))).toBe('')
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
  expect(mediaRate(preset('gemini-omni-extend'), 1, 10)).toBe(
    '750 credits/request'
  )
  expect(mediaRate(preset('gemini-omni-flash-1.1-extend'))).toBe(
    'From 2,400 credits/request'
  )
  expect(mediaRate(preset('gemini-omni-flash-1.1-i2v'))).toBe(
    'From 180 credits/s'
  )
  expect(mediaRate(preset('gemini-omni-flash-1.1-i2v'), 1, 10)).toBe(
    'From 1,800 credits · 180 credits/s'
  )
  expect(mediaRate(preset('seedream-5.5-edit'))).toBe('From 24 credits/image')
  expect(mediaRate(preset('seedream-5.5-layer'))).toBe('From 60 credits/layer')
  expect(mediaRate(preset('gpt-image-2'))).toBe(
    'In 12 · Out 72 credits/1K tokens'
  )
  expect(mediaRate(preset('seedance-2.5-flash-r2v'))).toBe(
    'From 100.5 credits/s'
  )
  expect(mediaRate(preset('happywan-lite'))).toBe('From 90 credits/s')
  expect(mediaRate(preset('happywan-lite'), 1, 5, '720P')).toBe(
    '900 credits · 180 credits/s'
  )
})

test('shows distinct minimums per unit and only for the supplied workflow IDs', () => {
  const ids = ['gemini-omni-flash-1.1-extend', 'gemini-omni-flash-1.1-i2v']
  expect(familyRate(ids.map(preset))).toBe(
    'From 2,400 credits/request · From 180 credits/s'
  )
  expect(familyRate([...ids, 'gemini-omni-flash-1.1-r2v'].map(preset))).toBe(
    'From 2,400 credits/request · From 108 credits/s'
  )
  expect(familyRate(['gemini-omni-t2v', 'gemini-omni-i2v'].map(preset))).toBe(
    '750 credits/request'
  )
  expect(familyRate(['veo3-1-fast-4k', 'veo3-1-lite-4k'].map(preset))).toBe(
    'From 1,200 credits/request'
  )
})

test('keeps 1,000 credits per USD even with a stale currency setting and applies the group once', () => {
  useSystemConfigStore.getState().setConfig({
    currency: {
      ...DEFAULT_CURRENCY_CONFIG,
      quotaDisplayType: 'CUSTOM',
      customCurrencySymbol: '积分',
      customCurrencyExchangeRate: 2000,
    },
  })
  expect(formatGenerationQuota(6250)).toBe('12.5 credits')
  expect(mediaRate(preset('gpt-image-2-1k'), 1.25)).toBe('37.5 credits/request')
  expect(mediaRate(preset('gemini-omni-flash-1.1-i2v'), 0)).toBe('0 credits/s')
  expect(mediaRate(preset('gpt-image-2-1k'), Number.NaN)).toBe('')
})

test.each([
  ['en', 'en', 'From 100.5 credits/s'],
  ['zhCN', 'zh', '100.5 积分/秒起'],
  ['zhTW', 'zh-TW', '100.5 點/秒起'],
  ['ja', 'ja', '100.5 ポイント/秒〜'],
  ['ru', 'ru', 'От 100,5 кр./с'],
  ['vi', 'vi', 'Từ 100,5 điểm/giây'],
  ['fr', 'fr', 'Dès 100,5 crédits/s'],
  ['not_a_locale', 'en', 'From 100.5 credits/s'],
])(
  'formats fractional starting prices in %s',
  async (locale, file, expected) => {
    const messages = JSON.parse(
      readFileSync(`src/i18n/locales/${file}.json`, 'utf8')
    )
    i18n.addResourceBundle(locale, 'translation', messages.translation)
    await i18n.changeLanguage(locale)
    expect(mediaRate(preset('seedance-2.5-flash-r2v'))).toBe(expected)
    expect(formatGenerationQuota(50250)).toBe(
      messages.translation['{{value}} credits'].replace(
        '{{value}}',
        expected.match(/100[.,]5/)?.[0]
      )
    )
  }
)

test('applies the Seedance price across versions, resolutions and restricted variants', () => {
  expect(mediaRate(preset('seedance-1.0-lite-t2v'))).toBe('From 50 credits/s')
  expect(mediaRate(preset('seedance-2.0-t2v'))).toBe('From 157.5 credits/s')
  for (const resolution of ['720P', '1080P']) {
    expect(
      mediaRate(preset('seedance-2.5-spicy-t2v'), 1, undefined, resolution)
    ).toBe('From 250 credits/s')
  }
  expect(mediaRate(preset('wan2.7-t2v'))).toBe('From 300 credits/s')
})

test('uses the channel override before comparing family prices and never guesses complex rules', () => {
  const price = {
    model_name: 'wan2.7-t2v',
    billing_expr: 'tier("base", u("cost_usd") * 8)',
    billing_plugin_variants: [
      {
        plugin_key: 'meshkey',
        billing_mode: 'tiered_expr' as const,
        plugin_name: 'MeshKey',
        billing_usage_schema: {},
        billing_expr: 'tier("base", u("cost_usd") * 1.25)',
      },
    ],
  }
  expect(familyRate([preset('wan2.7-i2v'), price])).toBe('From 125 credits/s')
  expect(mediaRate(price, 2)).toBe('From 250 credits/s')
  expect(
    mediaRate({
      model_name: 'wan2.7-t2v',
      billing_mode: 'tiered_expr',
      billing_expr: 'tier("base", u("cost_usd") * 1)',
    })
  ).toBe('From 100 credits/s')
  expect(
    mediaRate({
      model_name: 'wan2.7-t2v',
      billing_mode: 'tiered_expr',
      billing_expr: 'tier("base", u("cost_usd") * 3) + 1',
    })
  ).toBe('')
})
