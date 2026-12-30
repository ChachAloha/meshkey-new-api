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
import i18n, { t } from 'i18next'

import { toIntlLocale } from '@/i18n/languages'
import {
  formatLocalCurrencyAmount,
  formatQuotaWithCurrency,
  getCurrencyDisplay,
} from '@/lib/currency'

// API fields stay in raw quota units. A site-wide currency choice must not
// change the number of credits a subscription grants or a generation costs.
export const CREDITS_PER_USD = 1000

function precision() {
  return {
    locale: toIntlLocale(i18n.resolvedLanguage || i18n.language),
    digitsLarge: 4,
    digitsSmall: 6,
    abbreviate: false,
  }
}

export function creditValue(usd: number): string {
  return formatLocalCurrencyAmount(usd * CREDITS_PER_USD, {
    ...precision(),
    showSymbol: false,
  })
}

export function formatGenerationQuota(quota: number): string {
  const { config, meta } = getCurrencyDisplay()
  if (meta.kind === 'custom' && meta.exchangeRate === CREDITS_PER_USD) {
    return formatQuotaWithCurrency(quota, precision())
  }
  return t('{{value}} credits', {
    value: creditValue(quota / config.quotaPerUnit),
  })
}
