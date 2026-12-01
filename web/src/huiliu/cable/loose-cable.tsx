/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { Link } from '@tanstack/react-router'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react'

import { CableLayer, type CableHandle } from './cable-layer'
import { restLength, type Point } from './rope'

type LooseCableProps = {
  /** What the cable is plugged into: the address that led nowhere. */
  from: string
  /** Label of the socket that takes the visitor home. */
  home: string
  /** Called once the plug sits in the home socket. */
  onPlugged: () => void
}

const SNAP_DISTANCE = 64

/**
 * A cable plugged in at one end and hanging loose at the other, next to a
 * socket labelled Home. Dragging the plug into that socket goes home; the
 * socket is also an ordinary link, so nothing depends on dragging.
 */
export function LooseCable(props: LooseCableProps) {
  const sceneRef = useRef<HTMLDivElement>(null)
  const cableRef = useRef<CableHandle>(null)
  const fromRef = useRef<HTMLSpanElement>(null)
  const homeRef = useRef<HTMLSpanElement>(null)
  const homePointRef = useRef<Point | null>(null)
  const heldRef = useRef(false)
  const lastRef = useRef<Point | null>(null)
  const pluggedRef = useRef(false)
  const [near, setNear] = useState(false)
  const [plugged, setPlugged] = useState(false)
  const onPlugged = props.onPlugged

  useLayoutEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    let hung = false
    const centre = (socket: HTMLElement | null, frame: DOMRect): Point => {
      const box = socket?.getBoundingClientRect() ?? frame
      return {
        x: box.left + box.width / 2 - frame.left,
        y: box.top + box.height / 2 - frame.top,
      }
    }
    const hang = () => {
      const frame = scene.getBoundingClientRect()
      const from = centre(fromRef.current, frame)
      const home = centre(homeRef.current, frame)
      homePointRef.current = home
      if (pluggedRef.current) {
        cableRef.current?.place(from, home, true)
        return
      }
      // Long enough to reach Home with the usual slack, so plugging it in
      // does not change the cable's length.
      const length = restLength(Math.hypot(home.x - from.x, home.y - from.y))
      // First time: it starts held out to the side and swings down.
      const start = hung
        ? undefined
        : { x: from.x + length * 0.55, y: from.y + length * 0.82 }
      hung = true
      cableRef.current?.hang(from, length, start)
    }
    hang()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(hang)
    observer.observe(scene)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!plugged) return
    cableRef.current?.pulse(1, 520)
    const timer = window.setTimeout(onPlugged, 700)
    return () => window.clearTimeout(timer)
  }, [plugged, onPlugged])

  const pointIn = (event: PointerEvent<HTMLElement>): Point => {
    const frame = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - frame.left, y: event.clientY - frame.top }
  }

  const isNear = (at: Point) => {
    const home = homePointRef.current
    return (
      home !== null && Math.hypot(at.x - home.x, at.y - home.y) <= SNAP_DISTANCE
    )
  }

  const letGo = (event: PointerEvent<HTMLElement>) => {
    if (!heldRef.current) return
    heldRef.current = false
    const home = homePointRef.current
    if (home && isNear(pointIn(event))) {
      pluggedRef.current = true
      cableRef.current?.plug(home)
      setPlugged(true)
    } else {
      cableRef.current?.release(1)
    }
    setNear(false)
  }

  return (
    <div
      ref={sceneRef}
      className='relay-fault-scene'
      onPointerMove={(event) => {
        const at = pointIn(event)
        const last = lastRef.current
        lastRef.current = at
        if (heldRef.current) {
          cableRef.current?.hold(1, at)
          setNear(isNear(at))
          return
        }
        if (event.pointerType === 'mouse' && last && !pluggedRef.current) {
          cableRef.current?.push(at, { x: at.x - last.x, y: at.y - last.y })
        }
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onPointerLeave={() => {
        lastRef.current = null
      }}
    >
      <p className='relay-fault-jack relay-fault-jack-from'>
        <span ref={fromRef} className='relay-fault-socket' aria-hidden='true' />
        <code>{props.from}</code>
      </p>
      <Link
        to='/'
        className='relay-fault-jack relay-fault-jack-home'
        data-near={near || plugged || undefined}
      >
        <span ref={homeRef} className='relay-fault-socket' aria-hidden='true' />
        <span>{props.home}</span>
      </Link>
      <CableLayer
        ref={cableRef}
        onPlugPointerDown={(end, event) => {
          if (end !== 1 || event.button !== 0 || pluggedRef.current) return
          event.preventDefault()
          event.currentTarget.setPointerCapture?.(event.pointerId)
          heldRef.current = true
        }}
      />
    </div>
  )
}
