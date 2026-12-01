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
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { LooseCable } from '../loose-cable'

// The test setup reports `prefers-reduced-motion: reduce`: the cable is drawn
// at rest and a plug lands where it is dropped without a flight.

const HOME = { x: 312, y: 212 }

function box(left: number, top: number, width: number, height: number) {
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  } as DOMRect
}

/** jsdom lays nothing out: give the scene and its two sockets a place. */
function layOut() {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      if (this.classList.contains('relay-fault-scene')) {
        return box(0, 0, 500, 400)
      }
      if (!this.classList.contains('relay-fault-socket')) return box(0, 0, 0, 0)
      if (this.closest('.relay-fault-jack-home')) {
        return box(HOME.x - 12, HOME.y - 12, 24, 24)
      }
      return box(28, 8, 24, 24)
    }
  )
}

async function showCable(onPlugged: () => void) {
  layOut()
  const root = createRootRoute()
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({
        getParentRoute: () => root,
        path: '/',
        component: () => (
          <LooseCable from='/missing' home='Home' onPlugged={onPlugged} />
        ),
      }),
    ]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  const view = render(<RouterProvider router={router} />)
  await screen.findByRole('link', { name: 'Home' })
  const scene = view.container.querySelector('.relay-fault-scene')
  const plug = view.container.querySelectorAll('[data-cable-plug]')[1]
  if (!scene || !plug) throw new Error('the cable was not drawn')
  return { scene, plug }
}

function dragPlugTo(
  cable: { scene: Element; plug: Element },
  at: { x: number; y: number }
) {
  fireEvent.pointerDown(cable.plug, { button: 0, pointerId: 1 })
  fireEvent.pointerMove(cable.scene, {
    pointerId: 1,
    clientX: at.x,
    clientY: at.y,
  })
  fireEvent.pointerUp(cable.scene, {
    pointerId: 1,
    clientX: at.x,
    clientY: at.y,
  })
}

describe('the loose cable on the page-not-found screen', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('names the address it is plugged into and offers Home as a link', async () => {
    await showCable(() => {})

    expect(screen.getByText('/missing')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute(
      'href',
      '/'
    )
  })

  it('goes home when the plug is dropped on the Home socket', async () => {
    const onPlugged = vi.fn()
    const cable = await showCable(onPlugged)
    vi.useFakeTimers()

    dragPlugTo(cable, { x: HOME.x + 20, y: HOME.y - 10 })
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute(
      'data-near'
    )
    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(onPlugged).toHaveBeenCalledTimes(1)
  })

  it('stays on the page when the plug is dropped anywhere else', async () => {
    const onPlugged = vi.fn()
    const cable = await showCable(onPlugged)
    vi.useFakeTimers()

    dragPlugTo(cable, { x: 120, y: 330 })
    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(onPlugged).not.toHaveBeenCalled()
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute(
      'data-near'
    )
  })

  it('does not let the plugged-in end be pulled out', async () => {
    const onPlugged = vi.fn()
    const cable = await showCable(onPlugged)
    const pluggedIn =
      cable.plug.parentElement?.querySelector('[data-cable-plug]')
    if (!pluggedIn) throw new Error('the first plug was not drawn')
    vi.useFakeTimers()

    dragPlugTo({ scene: cable.scene, plug: pluggedIn }, HOME)
    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(onPlugged).not.toHaveBeenCalled()
  })
})
