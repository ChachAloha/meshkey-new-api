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

import {
  defaultMediaMultiplier,
  mediaMultiplier,
  mediaPriceExpression,
  parseMediaMultiplier,
} from '../media-multiplier'
import { isSpicyGroup, mediaPolicy } from '../media-policy'
import cases from './media-policy-cases.json'

test.each(Object.entries(cases.defaults))('preset for %s', (model, value) => {
  expect(defaultMediaMultiplier(model)).toBe(value)
  expect(parseMediaMultiplier(mediaPriceExpression(model))).toBe(value)
})

test.each(cases.expressions)('flat USD cost $rule', ({ rule, expected }) => {
  expect(parseMediaMultiplier(rule) ?? null).toBe(expected)
})

test('requires a saved provider price in tiered mode and accepts either API name', () => {
  const base = {
    model_name: 'seedance-2.5-t2v',
    billing_mode: 'tiered_expr' as const,
  }
  const saved = { ...base, billing_expr: 'tier("base",u("cost_usd")*1)' }
  expect(mediaMultiplier(base)).toBeUndefined()
  expect(mediaMultiplier({ ...saved, billing_mode: 'ratio' })).toBeUndefined()
  expect(mediaMultiplier(saved)).toBe(1)
  const variant = { ...saved, plugin_name: 'Test', billing_usage_schema: {} }
  const price = (plugin_key: string) =>
    mediaMultiplier({
      ...saved,
      billing_plugin_variants: [{ ...variant, plugin_key }],
    })
  expect(price(mediaPolicy.pluginKey)).toBe(1)
  expect(price(mediaPolicy.publicPluginKey)).toBe(1)
  expect(price('another')).toBeUndefined()
})

test('recognizes only the two Spicy group names', () => {
  expect(isSpicyGroup(mediaPolicy.spicyGroup)).toBe(true)
  expect(isSpicyGroup(mediaPolicy.publicSpicyGroup)).toBe(true)
  expect(isSpicyGroup(mediaPolicy.defaultGroup)).toBe(false)
  expect(isSpicyGroup(`${mediaPolicy.spicyGroup}-extra`)).toBe(false)
})
