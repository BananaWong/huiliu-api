/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { HealthStats } from '../api'
import { ChannelHealthPage } from '../channel-health-page'
import { ModelStatusPage } from '../model-status-page'

// The health API reports success_rate as a fraction (1 = every request succeeded).
const healthApi = vi.hoisted(() => ({
  getModelStatus: vi.fn(),
  getChannelHealth: vi.fn(),
}))

vi.mock('../api', () => healthApi)

function show(page: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>{page}</QueryClientProvider>
  )
}

function stats(requests: number, successes: number): HealthStats {
  return {
    requests,
    successes,
    failures: requests - successes,
    success_rate: requests ? successes / requests : 0,
    p50_seconds: 12,
    p90_seconds: 30,
    last_success_at: 0,
    last_failure_at: 0,
    consecutive_failures: 0,
  }
}

beforeEach(() => {
  healthApi.getModelStatus.mockReset()
  healthApi.getChannelHealth.mockReset()
})

describe('success rates on the health pages', () => {
  it('shows a model whose every request succeeded as 100 percent', async () => {
    healthApi.getModelStatus.mockResolvedValue([
      {
        model: 'gpt-image-2',
        status: 'normal',
        requests: 6,
        success_rate: 1,
        p50_seconds: 15,
        last_success_at: 0,
      },
    ])
    show(<ModelStatusPage />)

    expect(await screen.findByText('100%')).toBeInTheDocument()
    expect(screen.queryByText('1%')).not.toBeInTheDocument()
  })

  it('shows a model with three of four requests succeeding as 75 percent', async () => {
    healthApi.getModelStatus.mockResolvedValue([
      {
        model: 'gpt-image-2.5',
        status: 'degraded',
        requests: 4,
        success_rate: 0.75,
        p50_seconds: 40,
        last_success_at: 0,
      },
    ])
    show(<ModelStatusPage />)

    expect(await screen.findByText('75%')).toBeInTheDocument()
  })

  it('shows channel and per-model rates as percentages on the channel health page', async () => {
    healthApi.getChannelHealth.mockResolvedValue({
      enabled: true,
      window_minutes: 30,
      channels: [
        {
          id: 16,
          name: 'image line',
          status: 1,
          managed: true,
          group: 'default',
          hour: stats(2, 1),
          day: stats(4, 4),
          models: [{ model: 'gpt-image-2', day: stats(4, 4) }],
        },
      ],
    })
    show(<ChannelHealthPage />)

    expect(await screen.findByText('50%')).toBeInTheDocument()
    expect(screen.getByText('100%')).toBeInTheDocument()
    expect(screen.getByText(/gpt-image-2: 100%/)).toBeInTheDocument()
  })
})
