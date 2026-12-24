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
import { useAuthStore } from '@/stores/auth-store'

// The public header only checks candidate accounts. On the collection page
// it shares the page's check, including the order of access and price refreshes.
export function useSpicyAccess({
  catalog,
  enabled = true,
}: {
  catalog: boolean
  enabled?: boolean
}) {
  const owner = useAuthStore((state) => state.auth.user?.id ?? 0)
  const sid = useAuthStore((state) => state.auth.session?.sid)
  const eligible = useAuthStore((state) => isSpicyGroup(state.auth.user?.group))
  const candidate = enabled && owner > 0 && eligible
  const access = useQuery({
    queryKey: [
      'pricing',
      'spicy-access',
      candidate ? owner : null,
      sid,
      catalog,
    ],
    enabled: candidate,
    queryFn: async ({ client, signal }) => {
      const { group } = await readAccount(owner)
      const { user, session } = useAuthStore.getState().auth
      if (
        signal.aborted ||
        user?.id !== owner ||
        session?.sid !== sid ||
        user.group !== group ||
        !isSpicyGroup(group)
      ) {
        return null
      }
      if (catalog) {
        await client.fetchQuery(pricingQuery({ owner, group, silent: true }))
      }
      return group
    },
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: 'always',
    retry: false,
    meta: { errorToast: false },
  })
  const group =
    candidate && access.isSuccess && access.isFetchedAfterMount
      ? access.data
      : undefined
  return { owner, access, group, denied: !candidate || group === null }
}
