/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { Footer } from '@/components/layout/components/footer'

import { AuthShell } from '../auth-shell'

const site = vi.hoisted(() => ({ footerHtml: '' }))

vi.mock('@/hooks/use-system-config', () => ({
  useSystemConfig: () => ({
    systemName: 'Relay',
    logo: '/logo.png',
    footerHtml: site.footerHtml,
    demoSiteEnabled: false,
    loading: false,
  }),
}))

vi.mock('@/hooks/use-status', () => ({
  useStatus: () => ({ status: null, loading: false, error: null }),
}))

function renderOnPage(page: ReactElement) {
  const root = createRootRoute()
  const paths = ['/', '/copyright']
  const router = createRouter({
    routeTree: root.addChildren(
      paths.map((path) =>
        createRoute({
          getParentRoute: () => root,
          path,
          component: () => page,
        })
      )
    ),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  render(<RouterProvider router={router} />)
}

beforeEach(() => {
  site.footerHtml = ''
})

describe('the link to the Copyright & licenses page', () => {
  it('is in the public footer', async () => {
    renderOnPage(<Footer columns={[]} showTagline={false} />)

    expect(
      await screen.findByRole('link', { name: 'Copyright & licenses' })
    ).toHaveAttribute('href', '/copyright')
  })

  it('stays when site settings replace the footer with custom content', async () => {
    site.footerHtml = '<p>Custom footer</p>'
    renderOnPage(<Footer columns={[]} showTagline={false} />)

    expect(await screen.findByText('Custom footer')).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Copyright & licenses' })
    ).toHaveAttribute('href', '/copyright')
  })

  it('replaces the attribution line the footer used to carry', async () => {
    renderOnPage(<Footer columns={[]} showTagline={false} />)

    await screen.findByRole('link', { name: 'Copyright & licenses' })
    expect(
      screen.queryByRole('link', { name: 'New API' })
    ).not.toBeInTheDocument()
  })

  it('is on the sign-in frame, beside the form and under it', async () => {
    renderOnPage(
      <AuthShell>
        <p>Form</p>
      </AuthShell>
    )

    await screen.findByText('Form')
    const links = screen.getAllByRole('link', { name: 'Copyright & licenses' })
    expect(links).toHaveLength(2)
    for (const link of links) expect(link).toHaveAttribute('href', '/copyright')
  })
})
