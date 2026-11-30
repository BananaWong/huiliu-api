/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { useLayoutEffect, useRef, type PointerEvent } from 'react'

import type { CableEnd } from './cable-engine'
import { CableLayer, type CableHandle } from './cable-layer'
import type { Point } from './rope'

/**
 * The cable on its own, hanging between two sockets. It carries no meaning
 * here: it can be brushed and tugged, and always returns to where it hangs.
 */
export function HangingCable() {
  const airRef = useRef<HTMLDivElement>(null)
  const cableRef = useRef<CableHandle>(null)
  const lastRef = useRef<Point | null>(null)
  const heldRef = useRef<CableEnd | null>(null)

  useLayoutEffect(() => {
    const air = airRef.current
    if (!air) return
    const hang = () => {
      const frame = air.getBoundingClientRect()
      const centers = [
        ...air.querySelectorAll<HTMLElement>('.relay-auth-socket'),
      ].map((socket) => {
        const box = socket.getBoundingClientRect()
        return {
          x: box.left + box.width / 2 - frame.left,
          y: box.top + box.height / 2 - frame.top,
        }
      })
      if (centers.length === 2) {
        cableRef.current?.place(centers[0], centers[1], true)
      }
    }
    hang()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(hang)
    observer.observe(air)
    return () => observer.disconnect()
  }, [])

  const pointIn = (event: PointerEvent<HTMLElement>): Point => {
    const frame = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - frame.left, y: event.clientY - frame.top }
  }

  const letGo = () => {
    if (heldRef.current === null) return
    cableRef.current?.release(heldRef.current)
    heldRef.current = null
  }

  return (
    <div
      ref={airRef}
      className='relay-auth-air'
      aria-hidden='true'
      onPointerMove={(event) => {
        const at = pointIn(event)
        const last = lastRef.current
        lastRef.current = at
        if (heldRef.current !== null) {
          cableRef.current?.hold(heldRef.current, at)
          return
        }
        if (event.pointerType === 'mouse' && last) {
          cableRef.current?.push(at, { x: at.x - last.x, y: at.y - last.y })
        }
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onPointerLeave={() => {
        lastRef.current = null
      }}
    >
      <span className='relay-auth-socket' />
      <span className='relay-auth-socket' />
      <CableLayer
        ref={cableRef}
        onPlugPointerDown={(end, event) => {
          if (event.button !== 0) return
          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
          heldRef.current = end
        }}
      />
    </div>
  )
}
