/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { useLocation } from '@tanstack/react-router'
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react'

import type { CableEnd } from '../cable/cable-engine'
import { CableLayer, type CableHandle } from '../cable/cable-layer'
import type { Point } from '../cable/rope'

/** Distance from a jack's right edge to the centre of its socket (see relay-system.css). */
const JACK_INSET = 20
const SNAP_DISTANCE = 30

const ACTIVE = "[data-active]:not([data-active='false'])"
// Entries that lead to a page. The chat list also holds entries that launch
// an outside client; those are not jacks.
const JACK =
  "a[href][data-sidebar='menu-button'], a[href][data-sidebar='menu-sub-button']"

function isShown(element: HTMLElement): boolean {
  if (element.getClientRects().length === 0) return false
  const box = element.getBoundingClientRect()
  return box.width > 0 && box.height > 0
}

/** Centre of the socket drawn at the right end of a navigation entry. */
function socketOf(jack: HTMLElement): Point {
  const box = jack.getBoundingClientRect()
  return { x: box.right - JACK_INSET, y: box.top + box.height / 2 }
}

/** The entry of the page being shown, while it is in the list. */
function activeJack(rail: HTMLElement): HTMLElement | null {
  const marked = rail.querySelectorAll<HTMLElement>(
    `[data-sidebar='menu-sub-button']${ACTIVE}, [data-sidebar='menu-button']${ACTIVE}`
  )
  return [...marked].find(isShown) ?? null
}

/**
 * The cable of the signed-in pages: plugged into the navigation entry of the
 * page on show at one end and into the socket beside the page at the other.
 * Changing page sends the plug to its new jack; the plug can also be carried to
 * another jack by hand. When the group of the page on show is folded, its
 * entries leave the list and the plug rests on the group's own row. It is
 * decoration over ordinary links: with no jack to plug into (or no room for
 * the rail) nothing is drawn.
 */
export function RackCable() {
  const hostRef = useRef<HTMLDivElement>(null)
  const cableRef = useRef<CableHandle>(null)
  const placedRef = useRef<[Point, Point] | null>(null)
  const heldRef = useRef(false)
  const nearRef = useRef<HTMLElement | null>(null)
  const jackRef = useRef<HTMLElement | null>(null)
  // The row of the group the jack sits in, and the page it was plugged in for.
  const groupRef = useRef<{ row: HTMLElement; href: string } | null>(null)
  const pressRef = useRef<Point | null>(null)
  const [shown, setShown] = useState(false)
  const href = useLocation({ select: (location) => location.href })

  const parts = useCallback(() => {
    const rack = hostRef.current?.parentElement
    const rail = rack?.querySelector<HTMLElement>(
      "[data-slot='sidebar-container']"
    )
    const socket = rack?.querySelector<HTMLElement>('.relay-rack-socket')
    if (!rail || !socket || !isShown(rail) || !isShown(socket)) return null
    return { rail, socket }
  }, [])

  /** Puts the plugs on their sockets. Returns whether the cable has a place. */
  const follow = useCallback(
    (instant: boolean) => {
      const found = parts()
      let jack = found && activeJack(found.rail)
      if (jack) {
        const row = jack
          .closest("[data-sidebar='menu-sub']")
          ?.closest("[data-sidebar='menu-item']")
          ?.querySelector<HTMLElement>("[data-sidebar='menu-button']")
        groupRef.current = row ? { row, href } : null
      } else if (
        found &&
        groupRef.current?.href === href &&
        groupRef.current.row.isConnected &&
        isShown(groupRef.current.row)
      ) {
        // The group was folded over the jack: the plug moves to its row.
        jack = groupRef.current.row
      }
      if (!found || !jack) {
        jackRef.current = null
        placedRef.current = null
        setShown(false)
        return
      }
      // The entry of a new page is brought into view, also when the list is
      // drawn after the page; a jack the visitor then scrolls away keeps the
      // cable at the edge of the list.
      const hop = jackRef.current !== jack
      if (hop) {
        jackRef.current = jack
        jack.scrollIntoView?.({ block: 'nearest' })
      }
      const list =
        jack.closest<HTMLElement>("[data-sidebar='content']") ?? found.rail
      const frame = list.getBoundingClientRect()
      const from = socketOf(jack)
      from.y = Math.min(Math.max(from.y, frame.top + 8), frame.bottom - 8)
      const box = found.socket.getBoundingClientRect()
      const to = { x: box.left + box.width / 2, y: box.top + box.height / 2 }
      const last = placedRef.current
      const moved =
        !last ||
        Math.hypot(last[0].x - from.x, last[0].y - from.y) >= 0.5 ||
        Math.hypot(last[1].x - to.x, last[1].y - to.y) >= 0.5
      setShown(true)
      if (!moved || heldRef.current) return
      // Following a jack that moves is done at once; a plug that changes
      // jack travels there.
      cableRef.current?.place(from, to, (instant && !hop) || !last)
      placedRef.current = [from, to]
    },
    [parts, href]
  )

  // A new page: the plug travels to its jack.
  useLayoutEffect(() => {
    follow(false)
  }, [href, follow])

  // Anything that moves the jacks without changing the page: the rail
  // scrolling, a group folding, the window resizing, a font arriving.
  useLayoutEffect(() => {
    const rack = hostRef.current?.parentElement
    if (!rack) return
    const settle = () => follow(true)
    rack.addEventListener('scroll', settle, true)
    window.addEventListener('resize', settle)
    void document.fonts?.ready.then(settle)
    let observer: ResizeObserver | undefined
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(settle)
      observer.observe(rack)
      for (const part of rack.querySelectorAll(
        "[data-sidebar='content'], [data-sidebar='group'], .relay-rack-frame"
      )) {
        observer.observe(part)
      }
    }
    // A group that folds takes its entries out of the list when its
    // animation ends, which changes no size: watch the list itself too.
    let watcher: MutationObserver | undefined
    const list = rack.querySelector("[data-slot='sidebar-container']")
    if (list && typeof MutationObserver !== 'undefined') {
      watcher = new MutationObserver(settle)
      watcher.observe(list, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-active', 'data-open', 'hidden'],
      })
    }
    return () => {
      rack.removeEventListener('scroll', settle, true)
      window.removeEventListener('resize', settle)
      observer?.disconnect()
      watcher?.disconnect()
    }
  }, [follow, href])

  const mark = (jack: HTMLElement | null) => {
    if (nearRef.current === jack) return
    nearRef.current?.removeAttribute('data-near')
    jack?.setAttribute('data-near', '')
    nearRef.current = jack
  }

  const nearestJack = (at: Point): HTMLElement | null => {
    const found = parts()
    if (!found) return null
    let best: HTMLElement | null = null
    let bestDistance = SNAP_DISTANCE
    for (const jack of found.rail.querySelectorAll<HTMLElement>(JACK)) {
      if (!isShown(jack)) continue
      const socket = socketOf(jack)
      const distance = Math.hypot(socket.x - at.x, socket.y - at.y)
      if (distance <= bestDistance) {
        best = jack
        bestDistance = distance
      }
    }
    return best
  }

  const letGo = () => {
    if (!heldRef.current) return
    heldRef.current = false
    const target = nearRef.current
    const pressed = pressRef.current !== null
    pressRef.current = null
    mark(null)
    cableRef.current?.release(0)
    // The jack is a link: following it changes the page, and the page change
    // is what moves the plug.
    if (target && !target.matches(ACTIVE)) {
      target.click()
      return
    }
    // A plug resting on a folded group covers the row's own control: a press
    // on it, without carrying it away, opens the group like the row would.
    const row = groupRef.current?.row
    if (pressed && row && jackRef.current === row) row.click()
  }

  return (
    <div
      ref={hostRef}
      className='relay-rack-cable'
      hidden={!shown}
      onPointerMove={(event: PointerEvent<HTMLDivElement>) => {
        if (!heldRef.current) return
        const at = { x: event.clientX, y: event.clientY }
        const from = pressRef.current
        if (from && Math.hypot(at.x - from.x, at.y - from.y) > 4) {
          pressRef.current = null
        }
        cableRef.current?.hold(0, at)
        mark(nearestJack(at))
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      <CableLayer
        ref={cableRef}
        grip={15}
        onPlugPointerDown={(end: CableEnd, event) => {
          if (end !== 0 || event.button !== 0) return
          event.preventDefault()
          event.currentTarget.setPointerCapture?.(event.pointerId)
          heldRef.current = true
          pressRef.current = { x: event.clientX, y: event.clientY }
        }}
      />
    </div>
  )
}
