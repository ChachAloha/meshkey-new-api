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
import { Link, useLocation } from '@tanstack/react-router'
import { ArrowUpRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { LanguageSwitcher } from '@/components/language-switcher'
import { NotificationPopover } from '@/components/notification-popover'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import { Button } from '@/components/ui/button'
import { SystemUpdateAction } from '@/features/system-update/system-update-action'
import { useNotifications } from '@/hooks/use-notifications'
import { useTopNavLinks } from '@/hooks/use-top-nav-links'
import { useAuthStore } from '@/stores/auth-store'

import type { TopNavLink } from '../types'
import { StudioNav, StudioWordmark } from './studio-nav'

export interface PublicHeaderProps {
  navLinks?: TopNavLink[]
  mobileLinks?: TopNavLink[]
  navContent?: React.ReactNode
  showThemeSwitch?: boolean
  showLanguageSwitcher?: boolean
  logo?: React.ReactNode
  siteName?: string
  homeUrl?: string
  leftContent?: React.ReactNode
  rightContent?: React.ReactNode
  showNavigation?: boolean
  showAuthButtons?: boolean
  showNotifications?: boolean
  className?: string
}

export function PublicHeader(props: PublicHeaderProps) {
  const { t } = useTranslation()
  const path = useLocation({ select: (loc) => loc.pathname })
  const [scrolled, setScrolled] = useState(false)
  const notifications = useNotifications()
  const signedIn = useAuthStore((state) => !!state.auth.user)
  const hasConsole = useTopNavLinks().some((link) => link.href === '/dashboard')
  useEffect(() => {
    const scroll = () => setScrolled(window.scrollY > 22)
    scroll()
    window.addEventListener('scroll', scroll, { passive: true })
    return () => window.removeEventListener('scroll', scroll)
  }, [])
  const hero = path === '/' || path === '/pricing' || path === '/pricing/'
  return (
    <header className='mk-header' data-overlay={hero && !scrolled}>
      <div className='mk-wrap mk-bar'>
        <div className='mk-brand-row @container/system-brand'>
          <StudioWordmark />
          {signedIn && <SystemUpdateAction presentation='version' />}
        </div>
        <StudioNav />
        <div className='mk-tools'>
          {props.showLanguageSwitcher !== false && <LanguageSwitcher />}
          {props.showThemeSwitch !== false && <ThemeSwitch />}
          {(signedIn || notifications.unreadCount > 0) &&
            props.showNotifications !== false && (
              <NotificationPopover
                open={notifications.popoverOpen}
                onOpenChange={notifications.setPopoverOpen}
                unreadCount={notifications.unreadCount}
                activeTab={notifications.activeTab}
                onTabChange={notifications.setActiveTab}
                notice={notifications.notice}
                announcements={notifications.announcements}
                loading={notifications.loading}
              />
            )}
          {signedIn && <ProfileDropdown />}
          {!signedIn && path !== '/sign-in' && (
            <Link className='mk-login' to='/sign-in'>
              {t('Sign in')}
            </Link>
          )}
          {hasConsole && (signedIn || path !== '/sign-in') && (
            <Button render={<Link to='/dashboard' />} className='mk-console'>
              {t('Console')}
              <ArrowUpRight />
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}
