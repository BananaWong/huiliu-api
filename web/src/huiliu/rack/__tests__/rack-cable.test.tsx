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
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { RackCable } from '../rack-cable'

// The test setup reports `prefers-reduced-motion: reduce`: the cable is placed
// at once, without a flight.

const ROW_HEIGHT = 34
const RAIL_WIDTH = 256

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

/** jsdom lays nothing out: place the rail, its rows and the page socket. */
function layOut() {
  const place = function (this: HTMLElement): DOMRect {
    if (this.dataset.slot === 'sidebar-container') {
      return box(0, 0, RAIL_WIDTH, 800)
    }
    if (this.classList.contains('relay-rack-socket')) {
      return box(270, 30, 14, 14)
    }
    const row = this.dataset.row
    if (row === undefined) return box(0, 0, 0, 0)
    return box(8, 100 + Number(row) * ROW_HEIGHT, RAIL_WIDTH - 16, ROW_HEIGHT)
  }
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    place
  )
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(
    function (this: HTMLElement) {
      const rect = place.call(this)
      const rects = rect.width > 0 ? [rect] : []
      return rects as unknown as DOMRectList
    }
  )
}

/** Centre of the socket at the right end of a row (20px in from its edge). */
function socketOfRow(row: number) {
  return {
    clientX: RAIL_WIDTH - 8 - 20,
    clientY: 100 + row * ROW_HEIGHT + ROW_HEIGHT / 2,
  }
}

async function showRack(options: {
  active: number | null
  onFollow: () => void
}) {
  layOut()
  const entries = ['Overview', 'API Keys', 'Wallet']
  const root = createRootRoute()
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({
        getParentRoute: () => root,
        path: '/',
        component: () => (
          <div>
            <div data-slot='sidebar-container'>
              {entries.map((entry, row) => (
                <a
                  key={entry}
                  href={`#${entry}`}
                  data-sidebar='menu-button'
                  data-row={row}
                  data-active={options.active === row ? '' : undefined}
                  onClick={(event) => {
                    event.preventDefault()
                    options.onFollow()
                  }}
                >
                  {entry}
                </a>
              ))}
            </div>
            <span className='relay-rack-socket' />
            <RackCable />
          </div>
        ),
      }),
    ]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  const view = render(<RouterProvider router={router} />)
  await screen.findByText('Overview')
  const cable = view.container.querySelector('.relay-rack-cable')
  const plugs = view.container.querySelectorAll('[data-cable-plug]')
  if (!cable || plugs.length !== 2) throw new Error('the cable was not drawn')
  return { cable, railPlug: plugs[0], pagePlug: plugs[1] }
}

/** A rail whose only entry sits in a group that folds, as on the settings pages. */
function FoldingRail() {
  const [open, setOpen] = useState(true)
  return (
    <div data-slot='sidebar-container'>
      <ul>
        <li data-sidebar='menu-item'>
          <button
            type='button'
            data-sidebar='menu-button'
            data-row={0}
            onClick={() => setOpen((value) => !value)}
          >
            Settings
          </button>
          {open && (
            <ul data-sidebar='menu-sub'>
              <li>
                <a
                  href='#site'
                  data-sidebar='menu-sub-button'
                  data-row={1}
                  data-active=''
                >
                  Site
                </a>
              </li>
            </ul>
          )}
        </li>
      </ul>
    </div>
  )
}

async function showFoldingRack() {
  layOut()
  const root = createRootRoute()
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({
        getParentRoute: () => root,
        path: '/',
        component: () => (
          <div>
            <FoldingRail />
            <span className='relay-rack-socket' />
            <RackCable />
          </div>
        ),
      }),
    ]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  const view = render(<RouterProvider router={router} />)
  await screen.findByText('Site')
  const cable = view.container.querySelector('.relay-rack-cable')
  const plugs = view.container.querySelectorAll('[data-cable-plug]')
  if (!cable || plugs.length !== 2) throw new Error('the cable was not drawn')
  return { cable, railPlug: plugs[0] }
}

/** Where the engine puts a plug whose socket is the one of this row. */
function plugAtRow(row: number) {
  const socket = socketOfRow(row)
  return `translate(${socket.clientX.toFixed(1)} ${socket.clientY.toFixed(1)})`
}

describe('the cable of signed-in pages', () => {
  it('is shown while the page on show has an entry in the rail', async () => {
    const rack = await showRack({ active: 1, onFollow: () => {} })

    expect(rack.cable).not.toHaveAttribute('hidden')
  })

  it('is left out when no entry belongs to the page on show', async () => {
    const rack = await showRack({ active: null, onFollow: () => {} })

    expect(rack.cable).toHaveAttribute('hidden')
  })

  it('follows the link of the jack its plug is dropped on', async () => {
    const onFollow = vi.fn()
    const rack = await showRack({ active: 0, onFollow })

    fireEvent.pointerDown(rack.railPlug, { button: 0, pointerId: 1 })
    fireEvent.pointerMove(rack.cable, { pointerId: 1, ...socketOfRow(2) })
    expect(screen.getByText('Wallet')).toHaveAttribute('data-near')
    fireEvent.pointerUp(rack.cable, { pointerId: 1, ...socketOfRow(2) })

    expect(onFollow).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Wallet')).not.toHaveAttribute('data-near')
  })

  it('goes nowhere when the plug is dropped away from the jacks', async () => {
    const onFollow = vi.fn()
    const rack = await showRack({ active: 0, onFollow })

    fireEvent.pointerDown(rack.railPlug, { button: 0, pointerId: 1 })
    fireEvent.pointerMove(rack.cable, {
      pointerId: 1,
      clientX: 600,
      clientY: 500,
    })
    fireEvent.pointerUp(rack.cable, {
      pointerId: 1,
      clientX: 600,
      clientY: 500,
    })

    expect(onFollow).not.toHaveBeenCalled()
  })

  it('goes nowhere when the plug is put back on its own jack', async () => {
    const onFollow = vi.fn()
    const rack = await showRack({ active: 1, onFollow })

    fireEvent.pointerDown(rack.railPlug, { button: 0, pointerId: 1 })
    fireEvent.pointerMove(rack.cable, { pointerId: 1, ...socketOfRow(1) })
    fireEvent.pointerUp(rack.cable, { pointerId: 1, ...socketOfRow(1) })

    expect(onFollow).not.toHaveBeenCalled()
  })

  it("rests on the group's row when the group of the page on show is folded", async () => {
    const rack = await showFoldingRack()
    expect(rack.railPlug.getAttribute('transform')).toContain(plugAtRow(1))

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))

    await waitFor(() =>
      expect(rack.railPlug.getAttribute('transform')).toContain(plugAtRow(0))
    )
    expect(screen.queryByText('Site')).not.toBeInTheDocument()
    expect(rack.cable).not.toHaveAttribute('hidden')
  })

  it('opens a folded group again when the plug resting on it is pressed', async () => {
    const rack = await showFoldingRack()
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    await waitFor(() =>
      expect(rack.railPlug.getAttribute('transform')).toContain(plugAtRow(0))
    )

    fireEvent.pointerDown(rack.railPlug, {
      button: 0,
      pointerId: 1,
      ...socketOfRow(0),
    })
    fireEvent.pointerUp(rack.cable, { pointerId: 1, ...socketOfRow(0) })

    expect(await screen.findByText('Site')).toBeVisible()
    await waitFor(() =>
      expect(rack.railPlug.getAttribute('transform')).toContain(plugAtRow(1))
    )
  })

  it('leaves a folded group folded when its plug is carried away and dropped', async () => {
    const rack = await showFoldingRack()
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    await waitFor(() =>
      expect(rack.railPlug.getAttribute('transform')).toContain(plugAtRow(0))
    )

    fireEvent.pointerDown(rack.railPlug, {
      button: 0,
      pointerId: 1,
      ...socketOfRow(0),
    })
    fireEvent.pointerMove(rack.cable, {
      pointerId: 1,
      clientX: 600,
      clientY: 500,
    })
    fireEvent.pointerUp(rack.cable, {
      pointerId: 1,
      clientX: 600,
      clientY: 500,
    })

    expect(screen.queryByText('Site')).not.toBeInTheDocument()
  })

  it('cannot be carried by the end that sits at the page', async () => {
    const onFollow = vi.fn()
    const rack = await showRack({ active: 0, onFollow })

    fireEvent.pointerDown(rack.pagePlug, { button: 0, pointerId: 1 })
    fireEvent.pointerMove(rack.cable, { pointerId: 1, ...socketOfRow(2) })
    fireEvent.pointerUp(rack.cable, { pointerId: 1, ...socketOfRow(2) })

    expect(onFollow).not.toHaveBeenCalled()
  })
})
