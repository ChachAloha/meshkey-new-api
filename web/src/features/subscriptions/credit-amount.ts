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

// Only creative views use this display conversion. API amounts, logs and
// account balances retain their original units.
function precision() {
  return {
    locale: toIntlLocale(i18n.resolvedLanguage || i18n.language),
    digitsLarge: 4,
    digitsSmall: 6,
    abbreviate: false,
  }
}

export function creditValue(usd: number): string {
  const { meta } = getCurrencyDisplay()
  const scale = meta.kind === 'custom' ? meta.exchangeRate : 1000
  return formatLocalCurrencyAmount(usd * scale, {
    ...precision(),
    showSymbol: false,
  })
}

export function formatGenerationQuota(quota: number): string {
  const { config, meta } = getCurrencyDisplay()
  if (meta.kind === 'custom') {
    return formatQuotaWithCurrency(quota, precision())
  }
  return t('{{value}} credits', {
    value: creditValue(quota / config.quotaPerUnit),
  })
}
