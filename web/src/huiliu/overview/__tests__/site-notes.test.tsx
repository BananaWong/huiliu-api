/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { SiteNotes } from '../site-notes'

const site = vi.hoisted(() => ({
  status: {} as Record<string, unknown>,
  getUptimeStatus: vi.fn(),
}))

vi.mock('@/hooks/use-status', () => ({
  useStatus: () => ({ status: site.status, loading: false, error: null }),
}))

vi.mock('@/features/dashboard/api', () => ({
  getUptimeStatus: site.getUptimeStatus,
}))

const announcement = {
  id: 1,
  content: 'Maintenance on Saturday',
  publishDate: '2026-12-01T12:00:00.000Z',
  type: 'warning',
}
const question = { id: 1, question: 'Does balance expire?', answer: 'No.' }

function showNotes() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <SiteNotes />
    </QueryClientProvider>
  )
}

beforeEach(() => {
  site.status = {}
  site.getUptimeStatus.mockReset()
  site.getUptimeStatus.mockResolvedValue({ success: true, data: [] })
})

describe('what the site has to say on the overview', () => {
  it('takes no room when the operator has written nothing', () => {
    site.status = { announcements: [], api_info: [], faq: [] }
    const view = showNotes()

    expect(view.container).toBeEmptyDOMElement()
  })

  it('shows the panels that have content and leaves out the ones that have none', () => {
    site.status = {
      announcements: [announcement],
      api_info: [],
      faq: [question],
    }
    showNotes()

    expect(screen.getByText('Maintenance on Saturday')).toBeVisible()
    expect(screen.getByText('Does balance expire?')).toBeVisible()
    expect(screen.getByText('Announcements')).toBeVisible()
    expect(screen.getByText('FAQ')).toBeVisible()
    expect(screen.queryByText('API Info')).not.toBeInTheDocument()
    expect(screen.queryByText('Uptime')).not.toBeInTheDocument()
  })

  it('leaves out a panel the operator has switched off, even with content in it', () => {
    site.status = {
      announcements: [announcement],
      announcements_enabled: false,
      faq: [question],
    }
    showNotes()

    expect(
      screen.queryByText('Maintenance on Saturday')
    ).not.toBeInTheDocument()
    expect(screen.getByText('Does balance expire?')).toBeVisible()
  })
})
