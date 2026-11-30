/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { PatchBay } from '../patch-bay'

// The test setup reports `prefers-reduced-motion: reduce`, so every change
// must land on its final state without waiting for the cable or the stream.

function panels() {
  const request = screen.getByRole('region', { name: 'Request' })
  const response = screen.getByRole('region', { name: 'Response' })
  return { request, response }
}

function allowMotion() {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList
  )
}

describe('PatchBay with motion allowed', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('plays the reply line by line after a pointer choice', () => {
    allowMotion()
    vi.useFakeTimers()
    render(<PatchBay origin='https://relay.test' />)
    const response = screen.getByRole('region', { name: 'Response' })

    fireEvent.click(
      screen.getByRole('radio', { name: /Generate images from text/ })
    )
    expect(within(response).getByRole('status')).toHaveTextContent(
      'Routing demo only'
    )
    expect(response).not.toHaveTextContent('b64_json')

    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(within(response).getByRole('status')).toHaveTextContent(
      'Demo response received'
    )
    expect(response).toHaveTextContent('b64_json')
  })

  it('shows the finished reply at once after a keyboard choice', async () => {
    allowMotion()
    const user = userEvent.setup()
    render(<PatchBay origin='https://relay.test' />)
    const response = screen.getByRole('region', { name: 'Response' })
    // The entrance has not played yet, so nothing has arrived.
    expect(within(response).getByRole('status')).toHaveTextContent(
      'Routing demo only'
    )

    act(() =>
      screen.getByRole('radio', { name: /List models available/ }).focus()
    )
    await user.keyboard('{ArrowDown}')

    expect(
      screen.getByRole('radio', { name: /Gemini native format/ })
    ).toBeChecked()
    expect(within(response).getByRole('status')).toHaveTextContent(
      'Demo response received'
    )
    expect(response).toHaveTextContent('"finishReason": "STOP"')
  })
})

describe('PatchBay', () => {
  it('opens on the Python request for /v1/models with the whole sample reply', () => {
    render(<PatchBay origin='https://relay.test' />)
    const { request, response } = panels()

    expect(screen.getByRole('radio', { name: 'Python' })).toBeChecked()
    expect(request).toHaveTextContent('GET /v1/models')
    expect(request).toHaveTextContent('base_url="https://relay.test/v1"')
    expect(response).toHaveTextContent('"object": "list"')
    expect(within(response).getByRole('status')).toHaveTextContent(
      'Demo response received'
    )
  })

  it('rewrites the request for the same endpoint when another client is chosen', async () => {
    const user = userEvent.setup()
    render(<PatchBay origin='https://relay.test' />)

    await user.click(screen.getByRole('radio', { name: 'cURL' }))

    const { request } = panels()
    expect(screen.getByRole('radio', { name: 'cURL' })).toBeChecked()
    expect(request).toHaveTextContent(
      "curl -fsS 'https://relay.test/v1/models'"
    )
    expect(request).not.toHaveTextContent('from openai import OpenAI')
  })

  it('moves to the next endpoint from the keyboard and shows its reply at once', async () => {
    const user = userEvent.setup()
    render(<PatchBay origin='https://relay.test' />)
    const endpoints = screen.getByRole('radiogroup', {
      name: 'Common API endpoints',
    })
    const models = within(endpoints).getByRole('radio', { checked: true })

    models.focus()
    await user.keyboard('{ArrowDown}')

    const { request, response } = panels()
    expect(
      within(endpoints).getByRole('radio', { checked: true })
    ).toHaveAccessibleName(/Gemini native format/)
    expect(request).toHaveTextContent(
      'POST /v1beta/models/{model}:generateContent'
    )
    expect(response).toHaveTextContent('"finishReason": "STOP"')
    expect(within(response).getByRole('status')).toHaveTextContent(
      'Demo response received'
    )
  })

  it('offers the request that is on screen for copying', async () => {
    const user = userEvent.setup()
    render(<PatchBay origin='https://relay.test' />)

    await user.click(
      screen.getByRole('radio', { name: /Chat with streaming support/ })
    )
    await user.click(screen.getByRole('button', { name: 'Copy code' }))

    expect(await navigator.clipboard.readText()).toContain(
      'client.chat.completions.create('
    )
  })

  it('keeps the reply marked as a sample after it is sent again', async () => {
    const user = userEvent.setup()
    render(<PatchBay origin='https://relay.test' />)

    await user.click(screen.getByRole('button', { name: 'Send demo request' }))

    const { response } = panels()
    expect(response).toHaveTextContent('"object": "list"')
    expect(response).toHaveTextContent(
      'This reply is a sample. Nothing is sent from this page.'
    )
  })
})
