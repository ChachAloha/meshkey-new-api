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
import { Link, useLocation } from '@tanstack/react-router'
import { ArrowUpRight, Menu } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useSpicyAccess } from '@/features/spicy/use-spicy-access'
import { useTopNavLinks } from '@/hooks/use-top-nav-links'
import { statusQueryOptions } from '@/lib/status-query'
import { useAuthStore } from '@/stores/auth-store'

export function StudioWordmark() {
  const { t } = useTranslation()
  return (
    <Link to='/' aria-label={t('Go to home')} className='mk-brand'>
      <img src='/mk/v1/wordmark.svg' width='626' height='108' alt='MeshKey' />
    </Link>
  )
}

export function StudioNav() {
  const { t } = useTranslation()
  const reduced = useReducedMotion()
  const path = useLocation({ select: (location) => location.pathname })
  const authenticated = useAuthStore((state) => !!state.auth.user)
  const [section, setSection] = useState('')
  const links = useTopNavLinks()
  // The regular links can use a saved status while the live settings load.
  const { data: liveStatus } = useQuery({
    ...statusQueryOptions,
    enabled: false,
  })
  const has = (href: string) => links.some((link) => link.href === href)
  const onSpicy = path === '/spicy' || path === '/spicy/'
  const { showLink: showSpicy } = useSpicyAccess({
    catalog: onSpicy,
    enabled: has('/pricing'),
  })
  useEffect(() => {
    if (path !== '/') return
    const check = () => {
      const guide = document.querySelector('#guide')
      const gallery = document.querySelector('#gallery')
      let current = ''
      if (
        gallery &&
        gallery.getBoundingClientRect().top < window.innerHeight * 0.43
      ) {
        current = 'gallery'
      }
      if (
        guide &&
        (guide.getBoundingClientRect().top < window.innerHeight * 0.43 ||
          window.innerHeight + window.scrollY >=
            document.documentElement.scrollHeight - 4)
      ) {
        current = 'guide'
      }
      setSection(current)
    }
    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [path])
  const nav = [
    {
      title: t('Studio home'),
      to: '/',
      hash: '',
      active: path === '/' && !section,
    },
    {
      title: t('Model Square'),
      to: '/pricing',
      hash: '',
      active: path.startsWith('/pricing'),
    },
    {
      title: 'Spicy',
      to: '/spicy',
      hash: '',
      active: onSpicy,
    },
    {
      title: t('Inspiration gallery'),
      to: '/',
      hash: 'gallery',
      active: path === '/' && section === 'gallery',
    },
    {
      title: t('API guide'),
      to: '/',
      hash: 'guide',
      active: path === '/' && section === 'guide',
    },
  ].filter((item) =>
    item.to === '/spicy' ? !!liveStatus && showSpicy : has(item.to)
  )
  const extra = links.filter(
    (link) => !['/', '/pricing', '/spicy', '/dashboard'].includes(link.href)
  )
  return (
    <>
      <nav aria-label={t('Main navigation')} className='mk-nav'>
        {nav.map((item) => (
          <Link
            key={item.title}
            to={item.to}
            hash={item.hash}
            hashScrollIntoView={{
              behavior: reduced || path !== '/' ? 'instant' : 'smooth',
              block: 'start',
            }}
            data-current={item.active}
            className='mk-nav-item'
          >
            {item.title}
          </Link>
        ))}
      </nav>
      <div className='mk-mobile-menu'>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger
            render={
              <Button
                variant='ghost'
                size='icon'
                aria-label={t('Toggle navigation menu')}
              />
            }
          >
            <Menu className='size-5' />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='min-w-48'>
            {nav.map((item) => (
              <DropdownMenuItem
                key={item.title}
                render={<Link to={item.to} hash={item.hash} />}
                className={item.active ? 'text-primary' : ''}
              >
                {item.title}
              </DropdownMenuItem>
            ))}
            {extra.map((link) => (
              <DropdownMenuItem
                key={link.href}
                render={
                  link.external ? (
                    <a href={link.href} target='_blank' rel='noreferrer' />
                  ) : (
                    <Link to={link.href} />
                  )
                }
              >
                {link.title}
              </DropdownMenuItem>
            ))}
            {!authenticated && (
              <DropdownMenuItem render={<Link to='/sign-in' />}>
                {t('Sign in')}
              </DropdownMenuItem>
            )}
            {has('/dashboard') && (
              <DropdownMenuItem render={<Link to='/dashboard' />}>
                {t('Console')}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  )
}

export function StudioFooterLinks() {
  const { t } = useTranslation()
  const links = useTopNavLinks()
  return (
    <nav className='mk-footer-links'>
      {links
        .filter(
          (link) =>
            link.href !== '/' &&
            link.href !== '/dashboard' &&
            link.href !== '/about'
        )
        .map((link) =>
          link.external ? (
            <a
              key={link.href}
              href={link.href}
              rel='noreferrer'
              target='_blank'
            >
              {link.title} <ArrowUpRight size={13} />
            </a>
          ) : (
            <Link key={link.href} to={link.href}>
              {link.title}
            </Link>
          )
        )}
      <Link to='/keys'>{t('API Keys')}</Link>
      <Link to='/usage-logs/$section' params={{ section: 'task' }}>
        {t('Task logs')}
      </Link>
    </nav>
  )
}
