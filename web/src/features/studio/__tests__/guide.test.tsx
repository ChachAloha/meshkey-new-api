import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { expect, test } from 'vitest'

import { StudioGuide } from '../guide'

async function openGuide(
  example: ComponentProps<typeof StudioGuide>['example'] = null
) {
  const user = userEvent.setup()
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => <StudioGuide example={example} />,
    }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { name: 'Developer API' })
  return user
}

test('the guide keeps code folded until expanded and copies the full authenticated sample', async () => {
  const user = await openGuide()
  expect(screen.getByRole('link', { name: 'Get an API key' })).toHaveAttribute(
    'href',
    '/keys'
  )
  const show = screen.getByRole('button', { name: 'Show code' })
  expect(show).toHaveAttribute('aria-expanded', 'false')
  await user.click(screen.getByRole('button', { name: 'Copy code' }))
  const curl = await navigator.clipboard.readText()
  expect(curl).toContain('/meshkey/v1/images/generations')
  expect(curl).toContain('Bearer $MESHKEY_API_KEY')
  expect(curl).toContain('"model": "gpt-image-2"')
  show.focus()
  await user.keyboard('{Enter}')
  expect(screen.getByRole('button', { name: 'Hide code' })).toHaveAttribute(
    'aria-expanded',
    'true'
  )
  expect(screen.getByText(/curl --fail-with-body/).textContent).toBe(curl)
})

test('gallery video selection expands its prompt and switches to the matching status URL', async () => {
  const user = await openGuide({
    kind: 'video',
    prompt: "A sailor's journey",
    imageUrl: '',
  })
  expect(screen.getByRole('tab', { name: 'Video' })).toHaveAttribute(
    'aria-selected',
    'true'
  )
  expect(screen.getByRole('link', { name: 'Veo 3.1 Fast' })).toHaveAttribute(
    'href',
    '/pricing/veo3-1-fast'
  )
  expect(screen.getByText(/curl --fail-with-body/)).toHaveTextContent(
    "A sailor'\\''s journey"
  )
  await user.click(screen.getByRole('button', { name: 'Check status' }))
  expect(screen.getByText(/curl --fail-with-body/)).toHaveTextContent(
    '/meshkey/v1/videos/status/$TASK_ID'
  )
  expect(screen.getByText(/curl --fail-with-body/)).not.toHaveTextContent(
    'prompt'
  )
})

test('upscaling uses the supplied absolute input address without a text prompt', async () => {
  const user = await openGuide({
    kind: 'upscale',
    prompt: '',
    imageUrl: '/mk/v1/glass.webp',
  })
  await user.click(screen.getByRole('button', { name: 'Copy code' }))
  const curl = await navigator.clipboard.readText()
  expect(curl).toContain('/meshkey/v1/images/generations')
  expect(curl).toContain(
    new URL('/mk/v1/glass.webp', window.location.origin).href
  )
  expect(curl).toContain('"task": "upscale"')
  expect(curl).not.toContain('"prompt"')
  await user.click(screen.getByRole('tab', { name: 'Image' }))
  expect(screen.getByRole('tab', { name: 'Image' })).toHaveAttribute(
    'aria-selected',
    'true'
  )
  expect(screen.getByRole('link', { name: 'GPT Image 2' })).toBeVisible()
})
