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
    expect(links.length).toBeGreaterThan(3)
    for (const link of links) {
      const section = article.querySelector((link as HTMLAnchorElement).hash)
      expect(section).toHaveTextContent(link.textContent ?? '')
    }
    expect(main.getByRole('link', { name: 'Contact Us' })).toHaveAttribute(
      'href',
      '/about/contact'
    )
  }
)

test('the sample inbox is inert and keyboard copy includes the selected topic and message', async () => {
  const user = userEvent.setup()
  const main = await openPage('contact')
  expect(main.getByText('support@meshkey.example')).toBeVisible()
  expect(main.getByText(/does not receive email/)).toBeVisible()
  expect(main.queryByRole('link')).not.toBeInTheDocument()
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
