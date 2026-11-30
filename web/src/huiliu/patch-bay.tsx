/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Button } from '@/components/ui/button'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'

import type { CableEnd } from './cable/cable-engine'
import { CableLayer, type CableHandle } from './cable/cable-layer'
import type { Point } from './cable/rope'
import {
  PATCH_CLIENTS,
  PATCH_ENDPOINTS,
  requestSample,
  responseSample,
  type PatchClient,
  type PatchEndpoint,
} from './patch-samples'

type Play = { id: number; instant: boolean; delay: number }

const SNAP_DISTANCE = 64

/**
 * The homepage instrument: one cable between "your application" and an API
 * endpoint. Wherever the cable is plugged decides which request is shown and
 * which sample reply plays. Both ends are also plain radio groups, so the
 * keyboard and screen readers get the same controls without the cable.
 */
export function PatchBay(props: { origin: string }) {
  const { t } = useTranslation()
  const titleId = useId()
  const [reduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const [client, setClient] = useState<PatchClient>('python')
  const [endpoint, setEndpoint] = useState<PatchEndpoint>('models')
  const [near, setNear] = useState<string | null>(null)
  const [play, setPlay] = useState<Play>({
    id: 0,
    instant: reduced,
    delay: 1150,
  })
  const [shown, setShown] = useState(0)

  const boardRef = useRef<HTMLDivElement>(null)
  const cableRef = useRef<CableHandle>(null)
  const socketsRef = useRef(new Map<string, HTMLElement>())
  const dragRef = useRef<{ end: CableEnd; near: string | null } | null>(null)
  const lastPointRef = useRef<Point | null>(null)
  const keyboardRef = useRef(false)
  const placedRef = useRef<[Point, Point] | null>(null)
  const enteredRef = useRef(reduced)
  const selectionRef = useRef<[PatchClient, PatchEndpoint]>([client, endpoint])

  const labels: Record<PatchEndpoint, string> = {
    chat: t('Chat with streaming support'),
    images: t('Generate images from text'),
    models: t('List models available to your key'),
    gemini: t('Gemini native format'),
  }
  // Phones have room for one word under each socket.
  const shortLabels: Record<PatchEndpoint, string> = {
    chat: t('Chat'),
    images: t('Images'),
    models: t('Models'),
    gemini: 'Gemini',
  }
  const active =
    PATCH_ENDPOINTS.find((item) => item.id === endpoint) ?? PATCH_ENDPOINTS[0]
  const code = requestSample(client, endpoint, props.origin)
  const reply = t('The line is connected.')
  const lines = useMemo(
    () => responseSample(endpoint, reply),
    [endpoint, reply]
  )
  const complete = shown >= lines.length

  const socketCenter = (id: string): Point | null => {
    const board = boardRef.current
    const socket = socketsRef.current.get(id)
    if (!board || !socket) return null
    const frame = board.getBoundingClientRect()
    const box = socket.getBoundingClientRect()
    return {
      x: box.left + box.width / 2 - frame.left,
      y: box.top + box.height / 2 - frame.top,
    }
  }

  const pointIn = (event: PointerEvent<HTMLElement>): Point => {
    const frame = event.currentTarget.getBoundingClientRect()
    return {
      x: Math.min(Math.max(event.clientX - frame.left, -24), frame.width + 24),
      y: Math.min(Math.max(event.clientY - frame.top, -24), frame.height + 24),
    }
  }

  const choose = (end: CableEnd, id: string, instant: boolean) => {
    if (end === 0) setClient(id as PatchClient)
    if (end === 1) setEndpoint(id as PatchEndpoint)
    setPlay((previous) => ({
      id: previous.id + 1,
      instant: instant || reduced,
      delay: 0,
    }))
  }

  // Keep the plugs in their sockets when the selection changes.
  useLayoutEffect(() => {
    selectionRef.current = [client, endpoint]
    const a = socketCenter(client)
    const b = socketCenter(endpoint)
    if (!a || !b) return
    const first = placedRef.current === null
    placedRef.current = [a, b]
    cableRef.current?.place(a, b, first || play.instant)
    // Entrance: the far plug starts loose and is plugged in by the effect below.
    if (first && !reduced) {
      cableRef.current?.drop(1, { x: a.x + 54, y: a.y + 176 })
    }
    // `play.instant` belongs to the same update as the selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, endpoint])

  // Entrance, once: the loose plug finds its socket.
  useEffect(() => {
    if (reduced) return
    const entrance = window.setTimeout(() => {
      enteredRef.current = true
      const [from, to] = selectionRef.current
      const a = socketCenter(from)
      const b = socketCenter(to)
      if (!a || !b) return
      placedRef.current = [a, b]
      cableRef.current?.place(a, b)
    }, 520)
    return () => window.clearTimeout(entrance)
  }, [reduced])

  // The sockets move without the selection changing: the window is resized,
  // the monospace font arrives late, or the language changes the labels. The
  // cable follows without a swing whenever a socket is no longer where the
  // plug was put.
  useEffect(() => {
    const board = boardRef.current
    if (!board) return
    const follow = () => {
      const placed = placedRef.current
      if (!placed || dragRef.current) return
      const [from, to] = selectionRef.current
      const a = socketCenter(from)
      const b = socketCenter(to)
      if (!a || !b) return
      const drift =
        Math.hypot(a.x - placed[0].x, a.y - placed[0].y) +
        Math.hypot(b.x - placed[1].x, b.y - placed[1].y)
      if (drift < 0.5) return
      placedRef.current = [a, b]
      cableRef.current?.place(a, b, true)
      if (!enteredRef.current) {
        cableRef.current?.drop(1, { x: a.x + 54, y: a.y + 176 })
      }
    }

    let cancelled = false
    document.fonts?.ready.then(() => {
      if (!cancelled) follow()
    })
    if (typeof ResizeObserver === 'undefined') {
      return () => {
        cancelled = true
      }
    }
    const observer = new ResizeObserver(follow)
    observer.observe(board)
    for (const column of board.querySelectorAll('.relay-jacks')) {
      observer.observe(column)
    }
    return () => {
      cancelled = true
      observer.disconnect()
    }
  }, [])

  // Scrolling moves the board; the cable lags behind it for a moment.
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const moved = window.scrollY - last
      last = window.scrollY
      cableRef.current?.jolt({
        x: 0,
        y: Math.min(Math.max(moved * 0.06, -5), 5),
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Play the sample reply: a pulse out, then one line back at a time.
  useEffect(() => {
    if (play.instant) {
      setShown(lines.length)
      return
    }
    setShown(0)
    let count = 0
    let stream = 0
    const send = window.setTimeout(() => {
      cableRef.current?.pulse(1, 620)
    }, play.delay)
    const receive = window.setTimeout(() => {
      stream = window.setInterval(() => {
        count += 1
        setShown(count)
        if (count % 2 === 1) cableRef.current?.pulse(-1, 460)
        if (count >= lines.length) window.clearInterval(stream)
      }, 130)
    }, play.delay + 640)
    return () => {
      window.clearTimeout(send)
      window.clearTimeout(receive)
      window.clearInterval(stream)
    }
  }, [play, lines])

  const startDrag = (end: CableEnd, event: PointerEvent<SVGGElement>) => {
    const board = boardRef.current
    if (event.button !== 0 || !board) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    keyboardRef.current = false
    dragRef.current = { end, near: null }
    const frame = board.getBoundingClientRect()
    cableRef.current?.hold(end, {
      x: event.clientX - frame.left,
      y: event.clientY - frame.top,
    })
  }

  const moveOverBoard = (event: PointerEvent<HTMLDivElement>) => {
    const at = pointIn(event)
    const drag = dragRef.current
    const last = lastPointRef.current
    lastPointRef.current = at
    if (!drag) {
      if (event.pointerType === 'mouse' && last) {
        cableRef.current?.push(at, { x: at.x - last.x, y: at.y - last.y })
      }
      return
    }

    cableRef.current?.hold(drag.end, at)
    const candidates = drag.end === 0 ? PATCH_CLIENTS : PATCH_ENDPOINTS
    let nearest: string | null = null
    let best = SNAP_DISTANCE
    for (const item of candidates) {
      const center = socketCenter(item.id)
      if (!center) continue
      const distance = Math.hypot(center.x - at.x, center.y - at.y)
      if (distance < best) {
        best = distance
        nearest = item.id
      }
    }
    drag.near = nearest
    setNear(nearest)
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    dragRef.current = null
    setNear(null)
    if (drag.near && event.type === 'pointerup') {
      // Aim the plug at its new socket before letting go, so it never heads
      // back to the old one first.
      const a = socketCenter(drag.end === 0 ? drag.near : client)
      const b = socketCenter(drag.end === 1 ? drag.near : endpoint)
      if (a && b) {
        placedRef.current = [a, b]
        cableRef.current?.place(a, b)
      }
      choose(drag.end, drag.near, false)
    }
    cableRef.current?.release(drag.end)
  }

  return (
    <div id='relay-quickstart' className='relay-bay'>
      <div
        ref={boardRef}
        className='relay-board'
        data-dragging={near === null ? undefined : ''}
        onKeyDownCapture={() => {
          keyboardRef.current = true
        }}
        onPointerDownCapture={() => {
          keyboardRef.current = false
        }}
        onPointerMove={moveOverBoard}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={() => {
          lastPointRef.current = null
        }}
      >
        <div className='relay-jacks relay-jacks-out'>
          <p id={`${titleId}-client`} className='relay-jacks-title'>
            {t('Your application')}
          </p>
          <RadioGroup
            aria-labelledby={`${titleId}-client`}
            value={client}
            onValueChange={(value) =>
              choose(0, String(value), keyboardRef.current)
            }
          >
            {PATCH_CLIENTS.map((item) => (
              <label
                key={item.id}
                className='relay-jack'
                data-near={near === item.id ? '' : undefined}
              >
                <span className='relay-jack-name'>{item.name}</span>
                <RadioGroupItem
                  value={item.id}
                  className='relay-socket'
                  ref={(node: HTMLElement | null) => {
                    if (node) socketsRef.current.set(item.id, node)
                  }}
                />
              </label>
            ))}
          </RadioGroup>
        </div>

        <div className='relay-jacks relay-jacks-in'>
          <p id={`${titleId}-endpoint`} className='relay-jacks-title'>
            {t('Common API endpoints')}
          </p>
          <RadioGroup
            aria-labelledby={`${titleId}-endpoint`}
            value={endpoint}
            onValueChange={(value) =>
              choose(1, String(value), keyboardRef.current)
            }
          >
            {PATCH_ENDPOINTS.map((item) => (
              <label
                key={item.id}
                className='relay-jack'
                data-near={near === item.id ? '' : undefined}
              >
                <RadioGroupItem
                  value={item.id}
                  className='relay-socket'
                  ref={(node: HTMLElement | null) => {
                    if (node) socketsRef.current.set(item.id, node)
                  }}
                />
                <span className='relay-jack-name relay-jack-wide'>
                  {labels[item.id]}
                </span>
                <span className='relay-jack-name relay-jack-narrow'>
                  {shortLabels[item.id]}
                </span>
                <code className='relay-jack-path relay-jack-wide'>
                  <span>{item.method}</span>{' '}
                  {item.path.split(/(?=\/|:)/).map((part, index) => (
                    <Fragment key={part}>
                      {index > 0 && <wbr />}
                      {part}
                    </Fragment>
                  ))}
                </code>
              </label>
            ))}
          </RadioGroup>
        </div>

        <p className='relay-board-hint'>
          {t('Drag a plug to another socket, or pick one from the lists.')}
        </p>
        <CableLayer ref={cableRef} onPlugPointerDown={startDrag} />
      </div>

      <div className='relay-readout'>
        <section
          className='relay-screen'
          aria-labelledby={`${titleId}-request`}
        >
          <header>
            <h2 id={`${titleId}-request`}>{t('Request')}</h2>
            <code>
              <span>{active.method}</span> {active.path}
            </code>
            <CopyButton value={code} aria-label={t('Copy code')} />
          </header>
          <pre tabIndex={0}>
            <code>{code}</code>
          </pre>
          <p className='relay-screen-note'>
            {t('Set RELAY_API_KEY to a key you created in the console.')}
          </p>
        </section>

        <section
          className='relay-screen'
          aria-labelledby={`${titleId}-response`}
        >
          <header>
            <h2 id={`${titleId}-response`}>{t('Response')}</h2>
            <span role='status'>
              {complete ? t('Demo response received') : t('Routing demo only')}
            </span>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={(event) =>
                setPlay((previous) => ({
                  id: previous.id + 1,
                  instant: reduced || event.detail === 0,
                  delay: 0,
                }))
              }
            >
              {t('Send demo request')}
            </Button>
          </header>
          <pre tabIndex={0} data-streaming={complete ? undefined : ''}>
            <code>{lines.slice(0, shown).join('\n')}</code>
          </pre>
          <p className='relay-screen-note'>
            {t('This reply is a sample. Nothing is sent from this page.')}
          </p>
        </section>
      </div>
    </div>
  )
}
