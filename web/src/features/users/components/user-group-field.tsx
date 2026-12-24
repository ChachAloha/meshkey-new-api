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
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { Combobox } from '@/components/ui/combobox'
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  DEFAULT_GROUP,
  SPICY_GROUP,
} from '@/features/model-pricing/media-policy'
import { SettingsSwitchField } from '@/features/system-settings/components/settings-form-layout'

type UserGroupFieldProps = {
  groups: string[]
  value?: string
  username: string
  onChange: (group: string) => void
  disabled: boolean
}

export function UserGroupField(props: UserGroupFieldProps) {
  const { t } = useTranslation()
  const id = useId()
  const [confirming, setConfirming] = useState(false)
  const enabled = props.value === SPICY_GROUP
  const otherGroup = !enabled && props.value !== DEFAULT_GROUP
  const destination = enabled ? DEFAULT_GROUP : SPICY_GROUP
  const unavailable = !props.groups.includes(destination)
  let description = t(
    'Changing Spicy access signs the user out. Turning it off restores the default group.'
  )
  if (otherGroup) {
    description = t(
      'This account has a custom group. Select the default group to use this switch.'
    )
  } else if (unavailable) {
    description = t('The required group is unavailable.')
  }

  function selectGroup(group: string | null) {
    if (!group || props.disabled || group === props.value) return
    if (group === SPICY_GROUP) {
      setConfirming(true)
      return
    }
    props.onChange(group)
  }

  return (
    <>
      <FormItem>
        <FormLabel>{t('Group')}</FormLabel>
        <FormControl>
          <Combobox
            options={props.groups.map((group) => ({
              value: group,
              label: group,
            }))}
            onValueChange={selectGroup}
            value={props.value}
            disabled={props.disabled}
            className='w-full'
            placeholder={t('Select a group')}
          />
        </FormControl>
        <FormMessage />
      </FormItem>
      <SettingsSwitchField
        controlId={id}
        label={t('Spicy model access (18+)')}
        description={description}
        checked={enabled}
        disabled={props.disabled || otherGroup || unavailable}
        onCheckedChange={() => selectGroup(destination)}
      />
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('Enable Spicy model access?')}
        desc={t(
          'Confirm that {{username}} is at least 18 and in a supported region. Saving moves this user from {{group}} to the Spicy group and signs them out.',
          { username: props.username, group: props.value }
        )}
        confirmText={t('Confirm eligibility')}
        disabled={props.disabled || !props.groups.includes(SPICY_GROUP)}
        handleConfirm={() => {
          props.onChange(SPICY_GROUP)
          setConfirming(false)
        }}
      />
    </>
  )
}
