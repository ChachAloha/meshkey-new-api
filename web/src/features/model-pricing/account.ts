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
import { getSelf } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'

async function fetchAccount(owner: number) {
  const result = await getSelf()
  if (
    !result.success ||
    result.data?.id !== owner ||
    typeof result.data.group !== 'string' ||
    !result.data.group
  ) {
    throw new Error('unauthorized')
  }
  const group = result.data.group as string
  const role: number | undefined =
    typeof result.data.role === 'number' ? result.data.role : undefined
  return { group, role }
}

export async function readAccount(owner: number, signal?: AbortSignal) {
  const auth = useAuthStore.getState().auth
  const { user, session } = auth
  // The same session can receive a new profile while /self is in flight.
  const isCurrent = () => {
    const current = useAuthStore.getState().auth
    return (
      !signal?.aborted &&
      user?.id === owner &&
      current.user === user &&
      current.session?.sid === session?.sid
    )
  }
  const { group, role } = await fetchAccount(owner).catch((error: unknown) => {
    if (auth.userVerifiedAt && isCurrent()) auth.invalidateUserVerification()
    throw error
  })
  if (
    user &&
    isCurrent() &&
    (user.group !== group || (role !== undefined && user.role !== role))
  ) {
    auth.setUser({ ...user, group, role: role ?? user.role })
  }
  return { group, role }
}
