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
import { useQuery } from '@tanstack/react-query'

import { readAccount } from '@/features/model-pricing/account'
import { isSpicyGroup } from '@/features/model-pricing/media-policy'
import { pricingQuery } from '@/features/pricing/api'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'

const NAV_PROFILE_MAX_AGE = 30_000

export function spicyAccessMode(
  account: { group?: string; role?: number } | null
) {
  if (isSpicyGroup(account?.group)) return 'member'
  if (account?.role === ROLE.ADMIN || account?.role === ROLE.SUPER_ADMIN) {
    return 'preview'
  }
  return null
}

// Login and session refresh already return the current profile. Only the
// navigation may use that snapshot. Each catalog visit still checks /self.
export function useSpicyAccess({
  catalog,
  enabled = true,
}: {
  catalog: boolean
  enabled?: boolean
}) {
  const owner = useAuthStore((state) => state.auth.user?.id ?? 0)
  const sid = useAuthStore((state) => state.auth.session?.sid)
  const verifiedAt = useAuthStore((state) => state.auth.userVerifiedAt)
  const mode = useAuthStore((state) => spicyAccessMode(state.auth.user))
  const candidate = enabled && owner > 0 && !!mode
  const preview = mode === 'preview' ? ('spicy' as const) : undefined
  const loginGroup = () => {
    const { user, session, accessToken, accessExpiresAt } =
      useAuthStore.getState().auth
    const now = Date.now()
    if (
      !candidate ||
      !verifiedAt ||
      now - verifiedAt >= NAV_PROFILE_MAX_AGE ||
      !sid ||
      session?.sid !== sid ||
      !session.current ||
      user?.id !== owner ||
      !accessToken ||
      !accessExpiresAt ||
      accessExpiresAt * 1000 <= now
    ) {
      return undefined
    }
    return user.group
  }
  const access = useQuery<string | null>({
    queryKey: [
      'pricing',
      'spicy-access',
      candidate ? owner : null,
      sid,
      catalog,
      mode,
    ],
    enabled: candidate,
    initialData: catalog ? undefined : loginGroup,
    initialDataUpdatedAt: verifiedAt ?? undefined,
    // Keep an already visible link during in-session navigation, even when
    // the login snapshot has aged out. Never carry it to another identity.
    placeholderData: (previous, query) => {
      const [, , previousOwner, previousSid, previousCatalog, previousMode] =
        query?.queryKey ?? []
      if (
        query?.state.status === 'success' &&
        previousCatalog !== catalog &&
        previousOwner === owner &&
        previousSid === sid &&
        previousMode === mode
      ) {
        return previous
      }
      return catalog ? loginGroup() : undefined
    },
    queryFn: async ({ client, signal }) => {
      const account = await readAccount(owner, signal)
      const { user, session } = useAuthStore.getState().auth
      if (
        signal.aborted ||
        user?.id !== owner ||
        session?.sid !== sid ||
        user.group !== account.group ||
        !mode ||
        spicyAccessMode(user) !== mode ||
        spicyAccessMode(account) !== mode
      ) {
        return null
      }
      if (catalog) {
        await client.fetchQuery(
          pricingQuery({ owner, group: account.group, preview, silent: true })
        )
      }
      return account.group
    },
    staleTime: catalog ? 0 : NAV_PROFILE_MAX_AGE,
    gcTime: 0,
    refetchOnWindowFocus: 'always',
    retry: false,
    meta: { errorToast: false },
  })
  const showLink = candidate && access.isSuccess && !!access.data
  const group =
    candidate &&
    access.isSuccess &&
    access.isFetchedAfterMount &&
    !access.isPlaceholderData
      ? access.data
      : undefined
  return {
    owner,
    access,
    showLink,
    group,
    preview,
    denied: !candidate || group === null,
  }
}
