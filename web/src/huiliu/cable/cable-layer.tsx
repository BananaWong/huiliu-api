/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type PointerEvent,
  type Ref,
} from 'react'

import { cn } from '@/lib/utils'

import { CableEngine, type CableEnd } from './cable-engine'
import type { Point } from './rope'

export type CableHandle = {
  place: (a: Point, b: Point, instant?: boolean) => void
  hang: (a: Point, length: number, from?: Point) => void
  plug: (b: Point) => void
  drop: (end: CableEnd, at: Point) => void
  hold: (end: CableEnd, at: Point) => void
  release: (end: CableEnd) => void
  push: (at: Point, delta: Point) => void
  jolt: (delta: Point) => void
  pulse: (direction: 1 | -1, duration: number) => void
}

type CableLayerProps = {
  ref?: Ref<CableHandle>
  className?: string
  /** Radius of the invisible area around a plug that takes the pointer. */
  grip?: number
  onPlugPointerDown?: (end: CableEnd, event: PointerEvent<SVGGElement>) => void
}

const ENDS: CableEnd[] = [0, 1]
const PULSE_SLOTS = [0, 1, 2, 3]

/**
 * The yellow cable, drawn over its parent (which must be positioned). All
 * coordinates are pixels from the parent's top-left corner. It is decoration
 * for assistive technology: the sockets it connects are real controls.
 */
export function CableLayer(props: CableLayerProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const engineRef = useRef<CableEngine | null>(null)

  // Layout effect: parents place the cable in their own layout effects.
  useLayoutEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const plugs = svg.querySelectorAll<SVGGElement>('[data-cable-plug]')
    const engine = new CableEngine(
      {
        strokes: [
          ...svg.querySelectorAll<SVGPathElement>('[data-cable-stroke]'),
        ],
        plugs: [plugs[0], plugs[1]],
        pulses: [...svg.querySelectorAll<SVGPathElement>('[data-cable-pulse]')],
      },
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
    engineRef.current = engine

    // A finger on a plug drags the plug, not the page. `touch-action` on SVG
    // children is not honoured everywhere, so cancel the scroll gesture here.
    const keepPage = (event: TouchEvent) => event.preventDefault()
    for (const plug of plugs) {
      plug.addEventListener('touchstart', keepPage, { passive: false })
    }

    // Nothing to animate while the cable is scrolled away.
    let observer: IntersectionObserver | undefined
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver((entries) => {
        engine.setVisible(entries.some((entry) => entry.isIntersecting))
      })
      observer.observe(svg)
    }
    return () => {
      observer?.disconnect()
      for (const plug of plugs) {
        plug.removeEventListener('touchstart', keepPage)
      }
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  useImperativeHandle(
    props.ref,
    () => ({
      place: (a, b, instant) => engineRef.current?.place(a, b, instant),
      hang: (a, length, from) => engineRef.current?.hang(a, length, from),
      plug: (b) => engineRef.current?.plug(b),
      drop: (end, at) => engineRef.current?.drop(end, at),
      hold: (end, at) => engineRef.current?.hold(end, at),
      release: (end) => engineRef.current?.release(end),
      push: (at, delta) => engineRef.current?.push(at, delta),
      jolt: (delta) => engineRef.current?.jolt(delta),
      pulse: (direction, duration) =>
        engineRef.current?.pulse(direction, duration),
    }),
    []
  )

  return (
    <svg
      ref={svgRef}
      className={cn('relay-cable', props.className)}
      aria-hidden='true'
      focusable='false'
    >
      <path data-cable-stroke className='relay-cable-shadow' />
      <path data-cable-stroke className='relay-cable-under' />
      <path data-cable-stroke className='relay-cable-body' />
      <path data-cable-stroke className='relay-cable-light' />
      {PULSE_SLOTS.map((slot) => (
        <path key={slot} data-cable-pulse className='relay-cable-pulse' />
      ))}
      {ENDS.map((end) => (
        <g
          key={end}
          data-cable-plug
          className='relay-plug'
          onPointerDown={(event) => props.onPlugPointerDown?.(end, event)}
        >
          <circle className='relay-plug-grip' r={props.grip ?? 26} />
          <g className='relay-plug-shape'>
            <rect
              className='relay-plug-pin'
              x='-5'
              y='-4.5'
              width='14'
              height='9'
              rx='2'
            />
            <rect
              className='relay-plug-boot'
              x='6'
              y='-11'
              width='38'
              height='22'
              rx='8'
            />
            <path className='relay-plug-ridge' d='M18 -6V6M24 -6V6M30 -6V6' />
          </g>
        </g>
      ))}
    </svg>
  )
}
