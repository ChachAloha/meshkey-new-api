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
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { saveCanvasDraft } from '@/features/studio/canvas-draft'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'
import {
  DEFAULT_CURRENCY_CONFIG,
  useSystemConfigStore,
} from '@/stores/system-config-store'

import { Canvas } from '../index'

let client: QueryClient
beforeEach(() => {
  useAuthStore.getState().auth.setUser({ id: 8, username: 'creator', role: 1 })
  useSystemConfigStore.getState().setConfig({
    currency: {
      ...DEFAULT_CURRENCY_CONFIG,
      quotaDisplayType: 'CUSTOM',
      customCurrencySymbol: '积分',
      customCurrencyExchangeRate: 1000,
    },
  })
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})
afterEach(() => {
  cleanup()
  client.clear()
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  window.localStorage.clear()
  window.sessionStorage.clear()
  vi.restoreAllMocks()
})

const success = (data: unknown) => ({ data: { success: true, data } })

async function openModel(model: string, allowed = [model], ratio = 1) {
  const responses: Record<string, unknown> = {
    '/api/user/self': { id: 8, group: 'creator' },
    '/api/user/models': allowed,
    '/api/subscription/self': { subscriptions: [] },
  }
  vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (url === '/api/pricing') {
      return {
        data: {
          success: true,
          group_ratio: { creator: ratio },
          data: allowed.map((model_name) => ({
            model_name,
            billing_mode: 'tiered_expr',
            billing_expr: 'tier("base", u("cost_usd") * 1.5)',
          })),
        },
      }
    }
    if (!(url in responses)) throw new Error(`Unexpected request ${url}`)
    return success(responses[url])
  })
  const post = vi.spyOn(api, 'post').mockResolvedValue(
    success({
      quota: 20000,
      balance: 50000,
      unlimited: false,
      fallback: false,
      quote_id: 'hold',
      expires_at: Math.floor(Date.now() / 1000) + 3600,
    })
  )
  saveCanvasDraft({ kind: 'video', model, details: true })
  const router = createRouter({
    routeTree: createRootRoute({ component: Canvas }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  await router.load()
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  return { user: userEvent.setup(), post }
}

const details = () => screen.findByRole('region', { name: 'Model details' })

test('opens the exact handoff and allows switching only authorized variants without losing text', async () => {
  const { user, post } = await openModel('gemini-omni-extend', [
    'gemini-omni-i2v',
    'gemini-omni-extend',
    'gemini-omni-t2v',
    'veo3-1-fast',
  ])
  const panel = within(await details())
  expect(panel.getByText('gemini-omni-extend')).toBeVisible()
  expect(
    panel.getByRole('link', { name: 'Model documentation' })
  ).toHaveAttribute('href', '/pricing/gemini-omni-extend')
  expect(panel.getByText('Add a reference video.')).toBeVisible()
  const variants = within(panel.getByRole('group', { name: 'Model variants' }))
  expect(variants.getAllByRole('button')).toHaveLength(3)
  const prompt = screen.getByRole('textbox', { name: 'Creative prompt' })
  await user.type(prompt, 'Clouds')
  await user.click(
    variants.getByRole('button', { name: 'Gemini Omni Image to Video' })
  )
  expect(panel.getByText('gemini-omni-i2v')).toBeVisible()
  expect(panel.getByText('Add a reference image.')).toBeVisible()
  expect(
    variants.getByRole('button', { name: 'Gemini Omni Image to Video' })
  ).toHaveAttribute('aria-pressed', 'true')
  expect(prompt).toHaveValue('Clouds')
  expect(post).not.toHaveBeenCalled()
})

test('selecting a prompt populates the editor and preserves the selected model until a quote is requested', async () => {
  const { user, post } = await openModel('gemini-omni-t2v')
  const panel = within(await details())
  const example = panel.getAllByRole('button', { name: /Use this prompt/ })[0]
  await user.click(example)
  const prompt = screen.getByRole('textbox', { name: 'Creative prompt' })
  expect(prompt).not.toHaveValue('')
  expect(post).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: 'Generate' }))
  const dialog = within(await screen.findByRole('alertdialog'))
  expect(dialog.getByText('积分 40')).toBeVisible()
  expect(post).toHaveBeenCalledTimes(1)
  expect(post).toHaveBeenCalledWith(
    '/api/canvas/quote',
    expect.objectContaining({
      payload: expect.objectContaining({
        model: 'gemini-omni-t2v',
        prompt: expect.any(String),
      }),
    }),
    expect.any(Object)
  )
})

test('changes the estimated credits when duration or account ratio changes without requesting a hold', async () => {
  const { user, post } = await openModel(
    'gemini-omni-flash-1.1-t2v',
    undefined,
    2
  )
  await details()
  const composer = within(screen.getByRole('region', { name: 'Canvas' }))
  expect(await composer.findByText(/1,?800 credits/)).toBeVisible()
  await user.selectOptions(
    composer.getByRole('combobox', { name: 'Clip length' }),
    '4'
  )
  expect(composer.getByText(/720 credits/)).toBeVisible()
  expect(post).not.toHaveBeenCalled()
})

test('closing and reopening details keeps the editor accessible and the model selected', async () => {
  const { user } = await openModel('gemini-omni-t2v')
  const panel = within(await details())
  const trigger = screen.getByRole('button', { name: 'Model details' })
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await user.click(panel.getByRole('button', { name: 'Close panel' }))
  expect(
    screen.queryByRole('region', { name: 'Model details' })
  ).not.toBeInTheDocument()
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
  expect(trigger).toHaveFocus()
  await user.keyboard('{Enter}')
  expect(within(await details()).getByText('gemini-omni-t2v')).toBeVisible()
  await user.keyboard('{Escape}')
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
  expect(trigger).toHaveFocus()
})

test('labels the base rate when the current account ratio is unknown', async () => {
  await openModel('gemini-omni-t2v', undefined, Number.NaN)
  const panel = within(await details())
  expect(panel.getByText(/Base Price · 375 credits/)).toBeVisible()
})

test('a missing model never switches to another available variant or submits a quote', async () => {
  const { post } = await openModel('gemini-omni-t2v', ['gemini-omni-i2v'])
  await waitFor(() =>
    expect(screen.getByRole('alert')).toHaveTextContent(
      'This model is unavailable for your account.'
    )
  )
  expect(
    screen.queryByRole('region', { name: 'Model details' })
  ).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Generate' })).toBeDisabled()
  expect(post).not.toHaveBeenCalled()
})

test('reference-only models show every mandatory input instead of a prompt list', async () => {
  await openModel('motion-control-m1')
  const panel = within(await details())
  expect(panel.getByText('Add a reference image.')).toBeVisible()
  expect(panel.getByText('Add a reference video.')).toBeVisible()
  expect(
    panel.queryByRole('button', { name: /Use this prompt/ })
  ).not.toBeInTheDocument()
  expect(
    screen.queryByRole('textbox', { name: 'Creative prompt' })
  ).not.toBeInTheDocument()
})
