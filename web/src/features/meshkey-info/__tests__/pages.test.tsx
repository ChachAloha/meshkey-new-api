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
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import i18next from 'i18next'
import { afterEach, expect, test } from 'vitest'

import { MeshKeyInfoPage } from '../index'

let client: QueryClient
async function openPage(page: 'about' | 'contact' | 'privacy' | 'terms') {
  client = new QueryClient({ defaultOptions: { queries: { enabled: false } } })
  client.setQueryData(['status'], { system_name: 'MeshKey' })
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => <MeshKeyInfoPage page={page} />,
    }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  await router.load()
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  return within(await screen.findByRole('main'))
}
afterEach(async () => {
  cleanup()
  client.clear()
  await i18next.changeLanguage('en')
})

test('the footer keeps the four site links without the source download or open-source shortcut', async () => {
  await openPage('about')
  const links = within(screen.getByRole('contentinfo'))
    .getAllByRole('link')
    .map((link) => (link as HTMLAnchorElement).pathname)
  expect(links).toEqual(
    expect.arrayContaining([
      '/about',
      '/about/contact',
      '/privacy-policy',
      '/user-agreement',
    ])
  )
  expect(links).not.toContain('/studio-source.tar.gz')
  expect(links).not.toContain('/open-source')
})

test('the about page links to the catalog, contact page and hands-on guides', async () => {
  const main = await openPage('about')
  expect(main.getByRole('link', { name: 'Contact Us' })).toHaveAttribute(
    'href',
    '/about/contact'
  )
  expect(main.getByRole('link', { name: 'API guide' })).toHaveAttribute(
    'href',
    '/#guide'
  )
  expect(
    main.getByRole('link', { name: 'Inspiration gallery' })
  ).toHaveAttribute('href', '/#gallery')
  expect(
    main.getAllByRole('link', { name: 'Explore models' })[0]
  ).toHaveAttribute('href', '/pricing')
})

test.each([
  ['about', 'About Us', '关于我们'],
  ['contact', 'Contact Us', '联系我们'],
  ['privacy', 'Privacy Policy', '隐私政策'],
  ['terms', 'Terms of Service', '服务条款'],
] as const)(
  '%s switches in place between Chinese and English and falls back to English',
  async (page, en, zh) => {
    const main = await openPage(page)
    expect(main.getByRole('heading', { level: 1 })).toHaveTextContent(en)
    await act(async () => {
      await i18next.changeLanguage('zhCN')
    })
    expect(main.getByRole('heading', { level: 1 })).toHaveTextContent(zh)
    await act(async () => {
      await i18next.changeLanguage('fr')
    })
    expect(main.getByRole('heading', { level: 1 })).toHaveTextContent(en)
  }
)

test.each(['privacy', 'terms'] as const)(
  '%s links its table of contents to the article sections and provides a contact link',
  async (page) => {
    const main = await openPage(page)
    const links = within(
      main.getByRole('navigation', { name: 'On this page' })
    ).getAllByRole('link')
    const article = main.getByRole('article')
    expect(links.length).toBe(page === 'privacy' ? 11 : 13)
    for (const link of links) {
      const section = article.querySelector((link as HTMLAnchorElement).hash)
      expect(section).toHaveTextContent(link.textContent ?? '')
    }
    expect(
      within(article).getByRole('link', { name: 'Contact Us' })
    ).toHaveAttribute('href', '/about/contact')
    expect(
      within(article).getByRole('link', { name: 'support@meshkey.ai' })
    ).toHaveAttribute('href', 'mailto:support@meshkey.ai')
    expect(
      within(article).getByRole('link', { name: 'meshkey.ai' })
    ).toHaveAttribute('href', 'https://meshkey.ai')
    expect(
      within(article).getByRole('link', {
        name: page === 'privacy' ? 'Terms of Service' : 'Privacy Policy',
      })
    ).toHaveAttribute(
      'href',
      page === 'privacy' ? '/user-agreement' : '/privacy-policy'
    )
    expect(article.querySelector('#part-10 h2')).toHaveTextContent(/^10/)
    await act(async () => {
      await i18next.changeLanguage('zhCN')
    })
    expect(article).toHaveTextContent(
      page === 'privacy' ? '跨境处理' : '退款与账单异议'
    )
    expect(article).not.toHaveTextContent(/APIPod|meshkey\.example/i)
  }
)

test.each(['support', 'info'])(
  'the %s address can be opened or copied directly',
  async (name) => {
    const user = userEvent.setup()
    const main = await openPage('contact')
    const email = `${name}@meshkey.ai`
    expect(main.getByRole('link', { name: email })).toHaveAttribute(
      'href',
      `mailto:${email}`
    )
    await user.click(main.getByRole('button', { name: `Copy ${email}` }))
    expect(await navigator.clipboard.readText()).toBe(email)
  }
)

test('the draft goes to support or partnerships and preserves punctuation and line breaks', async () => {
  const user = userEvent.setup()
  const main = await openPage('contact')
  const topic = main.getByRole('combobox', { name: 'Topic' })
  const draft = main.getByRole('link', { name: 'Open email app' })
  expect(draft.getAttribute('href')).toMatch(/^mailto:support@meshkey\.ai\?/)
  await user.selectOptions(topic, 'Business partnerships')
  await user.type(
    main.getByRole('textbox', { name: 'Message' }),
    'A & B?{Enter}合作 #1 + 2'
  )
  const url = new URL((draft as HTMLAnchorElement).href)
  expect(url.pathname).toBe('info@meshkey.ai')
  expect(url.searchParams.get('subject')).toBe(
    'MeshKey · Business partnerships'
  )
  expect(url.searchParams.get('body')).toBe('A & B?\n合作 #1 + 2')
  await user.selectOptions(topic, 'Privacy and data requests')
  expect(draft.getAttribute('href')).toMatch(/^mailto:support@meshkey\.ai\?/)
})

test('keyboard copy includes the selected topic and message', async () => {
  const user = userEvent.setup()
  const main = await openPage('contact')
  expect(main.getByRole('button', { name: 'Copy message' })).toBeDisabled()
  await user.selectOptions(
    main.getByRole('combobox', { name: 'Topic' }),
    'Model access'
  )
  await user.type(
    main.getByRole('textbox', { name: 'Message' }),
    'Example model'
  )
  await user.tab()
  expect(main.getByRole('button', { name: 'Copy message' })).toHaveFocus()
  await user.keyboard('{Enter}')
  await main.findByRole('button', { name: 'Copied' })
  expect(await navigator.clipboard.readText()).toBe(
    'MeshKey · Model access\n\nExample model'
  )
})
