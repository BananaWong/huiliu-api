/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAuthStore } from '@/stores/auth-store'

import { Meters } from '../meters'

const dashboardApi = vi.hoisted(() => ({ getUserQuotaDates: vi.fn() }))

vi.mock('@/features/dashboard/api', () => dashboardApi)

function showMeters(quota: number) {
  useAuthStore.getState().auth.setUser({
    id: 1,
    username: 'root',
    role: 100,
    quota,
    used_quota: 0,
    request_count: 0,
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const root = createRootRoute()
  const router = createRouter({
    routeTree: root.addChildren(
      ['/', '/wallet'].map((path) =>
        createRoute({
          getParentRoute: () => root,
          path,
          component: () => <Meters />,
        })
      )
    ),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}

/** The amount shown under the "Balance" heading. */
async function balanceAmount() {
  const heading = await screen.findByRole('heading', { name: 'Balance' })
  const amount = heading.nextElementSibling
  if (!(amount instanceof HTMLElement)) throw new Error('no balance amount')
  return amount
}

beforeEach(() => {
  dashboardApi.getUserQuotaDates.mockReset()
  dashboardApi.getUserQuotaDates.mockResolvedValue({ success: true, data: [] })
})

describe('the meters of the overview', () => {
  it('writes out the whole of a balance far larger than its meter was drawn for', async () => {
    showMeters(5e17)

    const amount = await balanceAmount()
    const digits = amount.textContent.replaceAll(/\D/g, '')
    expect(digits.length).toBeGreaterThanOrEqual(13)
    expect(amount.textContent).not.toMatch(/…|\.\.\./)
  })

  it('tells the styles how long each amount is, so a long one is set smaller instead of being cut', async () => {
    showMeters(5e17)

    const amount = await balanceAmount()
    expect(amount.style.getPropertyValue('--relay-chars')).toBe(
      String(amount.textContent.length)
    )
  })

  it('does the same for an everyday balance', async () => {
    showMeters(100_000_000)

    const amount = await balanceAmount()
    expect(amount.textContent.length).toBeLessThan(12)
    expect(amount.style.getPropertyValue('--relay-chars')).toBe(
      String(amount.textContent.length)
    )
  })
})
