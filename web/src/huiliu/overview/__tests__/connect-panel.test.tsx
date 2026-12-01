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
import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAuthStore } from '@/stores/auth-store'

import { ConnectPanel } from '../connect-panel'

const keysApi = vi.hoisted(() => ({
  getApiKeys: vi.fn(),
  fetchTokenKey: vi.fn(),
}))

vi.mock('@/features/keys/api', () => keysApi)

vi.mock('@/hooks/use-status', () => ({
  useStatus: () => ({
    status: { server_address: 'https://relay.test/' },
    loading: false,
    error: null,
  }),
}))

function keyList(items: Array<{ id: number; name: string; key: string }>) {
  return {
    success: true,
    data: {
      items: items.map((item) => ({ ...item, status: 1 })),
      total: items.length,
      page: 1,
      page_size: 10,
    },
  }
}

function signIn(quota: number) {
  useAuthStore
    .getState()
    .auth.setUser({ id: 7, username: 'alice', role: 1, quota })
}

function showPanel(model?: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const root = createRootRoute()
  const router = createRouter({
    routeTree: root.addChildren(
      ['/', '/keys', '/wallet'].map((path) =>
        createRoute({
          getParentRoute: () => root,
          path,
          component: () => <ConnectPanel model={model} />,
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

beforeEach(() => {
  keysApi.getApiKeys.mockReset()
  keysApi.fetchTokenKey.mockReset()
})

describe('the connect panel of the overview', () => {
  it('tells an account without a key and without balance what to do first', async () => {
    signIn(0)
    keysApi.getApiKeys.mockResolvedValue(keyList([]))
    showPanel()

    const steps = await screen.findAllByRole('listitem')
    expect(steps).toHaveLength(2)
    expect(
      within(steps[0]).getByRole('link', { name: 'Create API Key' })
    ).toHaveAttribute('href', '/keys')
    expect(
      within(steps[1]).getByRole('link', { name: 'Wallet' })
    ).toHaveAttribute('href', '/wallet')
  })

  it('asks only for a key when the account already has balance', async () => {
    signIn(500_000)
    keysApi.getApiKeys.mockResolvedValue(keyList([]))
    showPanel()

    expect(await screen.findAllByRole('listitem')).toHaveLength(1)
    expect(
      screen.queryByRole('link', { name: 'Wallet' })
    ).not.toBeInTheDocument()
  })

  it('shows the address, the key and a sample for an account that has a key', async () => {
    signIn(500_000)
    keysApi.getApiKeys.mockResolvedValue(
      keyList([{ id: 3, name: 'demo', key: 'sk-A4x**********rkEj' }])
    )
    showPanel('gpt-4o')

    expect(await screen.findByText('demo')).toBeVisible()
    expect(screen.getByText('https://relay.test/v1')).toBeVisible()
    expect(screen.getByText('sk-A4x**********rkEj')).toBeVisible()
    const sample = screen.getByText(/chat\/completions/)
    expect(sample).toHaveTextContent('https://relay.test/v1/chat/completions')
    expect(sample).toHaveTextContent('"model": "gpt-4o"')
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
  })

  it('never puts the real key in the page', async () => {
    signIn(500_000)
    keysApi.getApiKeys.mockResolvedValue(
      keyList([{ id: 3, name: 'demo', key: 'sk-A4x**********rkEj' }])
    )
    showPanel()

    await screen.findByText('demo')
    expect(keysApi.fetchTokenKey).not.toHaveBeenCalled()
    expect(screen.getByText(/chat\/completions/)).toHaveTextContent(
      '$RELAY_API_KEY'
    )
  })
})
