/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import {
  createRope,
  hangRope,
  joltRope,
  pushRope,
  restLength,
  ropePath,
  settleRope,
  stepRope,
  type Point,
  type Rope,
} from './rope'

export type CableEnd = 0 | 1

export type CableNodes = {
  /** Shadow, underside, body and highlight strokes: all follow the same path. */
  strokes: SVGPathElement[]
  plugs: [SVGGElement, SVGGElement]
  pulses: SVGPathElement[]
}

type Pulse = { start: number; duration: number; direction: 1 | -1 }

/** A plug on its way to a socket: eased, with a small lift in the middle. */
type Flight = { from: Point; step: number; steps: number }

const STEP_MS = 1000 / 60
const PULSE_SPAN = 0.07
/** How far from its tip a plug's boot starts covering the cable, in pixels. */
const PLUG_OVERLAP = 12

/**
 * Drives one cable: holds the physics state, writes the SVG attributes each
 * frame and stops its own loop once the cable hangs still.
 */
export class CableEngine {
  private rope: Rope
  private ends: [Point, Point]
  private targets: [Point, Point]
  private held: [boolean, boolean] = [false, false]
  /** The second plug is in no socket: the cable hangs from the first. */
  private loose = false
  private flights: [Flight | null, Flight | null] = [null, null]
  private pulses: Pulse[] = []
  private frame = 0
  private last = 0
  private carry = 0
  private still = 0
  private visible = true
  private nodes: CableNodes
  private reduced: boolean

  constructor(nodes: CableNodes, reduced: boolean) {
    const origin = { x: 0, y: 0 }
    this.nodes = nodes
    this.reduced = reduced
    this.ends = [{ ...origin }, { ...origin }]
    this.targets = [{ ...origin }, { ...origin }]
    this.rope = createRope(origin, origin)
  }

  /** Moves the plugs to their sockets. `instant` skips the flight and the swing. */
  place(a: Point, b: Point, instant = false) {
    this.loose = false
    this.targets = [{ ...a }, { ...b }]
    if (instant || this.reduced) {
      this.ends = [{ ...a }, { ...b }]
      this.held = [false, false]
      this.flights = [null, null]
      settleRope(this.rope, a, b)
      this.draw(performance.now())
      return
    }
    this.fly(0)
    this.fly(1)
    this.wake()
  }

  /**
   * Hangs the cable from `a` with its second plug loose. Given `from`, the
   * cable starts stretched towards that point and swings down to rest.
   */
  hang(a: Point, length: number, from?: Point) {
    this.loose = true
    this.targets = [{ ...a }, { ...a }]
    this.held = [false, false]
    this.flights = [null, null]
    this.ends[0] = { ...a }
    hangRope(this.rope, a, length, this.reduced ? undefined : from)
    this.followLooseEnd()
    this.draw(performance.now())
    if (from && !this.reduced) this.wake()
  }

  /** Sends the loose plug into the socket at `b`. */
  plug(b: Point) {
    this.loose = false
    this.held[1] = false
    this.targets[1] = { ...b }
    if (this.reduced) {
      this.place(this.targets[0], b, true)
      return
    }
    this.fly(1)
    this.wake()
  }

  /** Puts one plug at `at` without touching where it belongs (used for the entrance). */
  drop(end: CableEnd, at: Point) {
    this.ends[end] = { ...at }
    settleRope(this.rope, this.ends[0], this.ends[1])
    this.draw(performance.now())
  }

  /** The pointer holds a plug at `at`. */
  hold(end: CableEnd, at: Point) {
    this.held[end] = true
    this.flights[end] = null
    this.ends[end] = this.loose ? this.withinReach(at) : { ...at }
    if (this.reduced) {
      if (this.loose) {
        for (let step = 0; step < 90; step++) {
          stepRope(this.rope, this.ends[0], this.ends[1])
        }
      } else {
        settleRope(this.rope, this.ends[0], this.ends[1], 90)
      }
      this.draw(performance.now())
      return
    }
    this.wake()
  }

  /** The pointer lets go: the plug returns to its socket. */
  release(end: CableEnd) {
    this.held[end] = false
    if (this.loose) {
      // Nothing to return to: it drops and swings until it hangs still.
      if (this.reduced) {
        hangRope(this.rope, this.ends[0], this.rope.length)
        this.followLooseEnd()
        this.draw(performance.now())
        return
      }
      this.wake()
      return
    }
    if (this.reduced) {
      this.place(this.targets[0], this.targets[1], true)
      return
    }
    this.fly(end)
    this.wake()
  }

  /** The pointer brushes the cable. */
  push(at: Point, delta: Point) {
    if (this.reduced) return
    if (pushRope(this.rope, at, delta, 26)) this.wake()
  }

  /** The page moved under the cable: it swings and settles. */
  jolt(delta: Point) {
    if (this.reduced || !this.visible) return
    joltRope(this.rope, delta)
    this.wake()
  }

  /** A light travels along the cable: 1 from the first plug to the second, -1 back. */
  pulse(direction: 1 | -1, duration: number) {
    if (this.reduced) return
    if (this.pulses.length >= this.nodes.pulses.length) this.pulses.shift()
    this.pulses.push({ start: performance.now(), duration, direction })
    this.wake()
  }

  /** Pauses the loop while the cable is scrolled out of view. */
  setVisible(visible: boolean) {
    this.visible = visible
    if (visible) this.wake()
  }

  dispose() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.visible = false
  }

  /** A loose cable cannot stretch: the held plug stays within its length. */
  private withinReach(at: Point): Point {
    const from = this.ends[0]
    const limit = Math.max(this.rope.length - 2, 1)
    const distance = Math.hypot(at.x - from.x, at.y - from.y)
    if (distance <= limit) return { ...at }
    return {
      x: from.x + ((at.x - from.x) * limit) / distance,
      y: from.y + ((at.y - from.y) * limit) / distance,
    }
  }

  private followLooseEnd() {
    const last = this.rope.count - 1
    this.ends[1] = { x: this.rope.x[last], y: this.rope.y[last] }
  }

  /** Sends a free plug towards its socket; a longer trip takes a little longer. */
  private fly(end: CableEnd) {
    if (this.held[end]) return
    const at = this.ends[end]
    const target = this.targets[end]
    const trip = Math.hypot(target.x - at.x, target.y - at.y)
    if (trip < 0.5) {
      this.ends[end] = { ...target }
      this.flights[end] = null
      return
    }
    this.flights[end] = {
      from: { ...at },
      step: 0,
      steps: Math.round(Math.min(Math.max(20 + trip / 30, 20), 42)),
    }
  }

  private wake() {
    this.still = 0
    if (this.frame || !this.visible) return
    this.last = 0
    this.frame = requestAnimationFrame(this.tick)
  }

  private tick = (now: number) => {
    this.frame = 0
    const elapsed = this.last ? Math.min(now - this.last, 64) : STEP_MS
    this.last = now
    this.carry += elapsed

    let moved = 0
    while (this.carry >= STEP_MS) {
      this.carry -= STEP_MS
      moved = Math.max(moved, this.advance())
    }
    this.draw(now)

    const busy =
      this.held[0] ||
      this.held[1] ||
      this.flights[0] !== null ||
      this.flights[1] !== null ||
      this.pulses.length > 0
    this.still = moved < 0.04 && !busy ? this.still + 1 : 0
    if (this.still < 24 && this.visible) {
      this.frame = requestAnimationFrame(this.tick)
    }
  }

  private advance(): number {
    for (const end of [0, 1] as const) {
      const flight = this.flights[end]
      if (!flight) continue
      const target = this.targets[end]
      flight.step += 1
      const t = Math.min(flight.step / flight.steps, 1)
      const eased = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
      const trip = Math.hypot(
        target.x - flight.from.x,
        target.y - flight.from.y
      )
      const lift = Math.sin(Math.PI * eased) * Math.min(trip * 0.12, 46)
      this.ends[end] = {
        x: flight.from.x + (target.x - flight.from.x) * eased,
        y: flight.from.y + (target.y - flight.from.y) * eased - lift,
      }
      if (t >= 1) {
        this.ends[end] = { ...target }
        this.flights[end] = null
      }
    }
    if (this.loose) {
      if (this.held[1]) return stepRope(this.rope, this.ends[0], this.ends[1])
      const moved = stepRope(this.rope, this.ends[0], null)
      this.followLooseEnd()
      return moved
    }
    const reach = Math.hypot(
      this.ends[1].x - this.ends[0].x,
      this.ends[1].y - this.ends[0].y
    )
    // The length follows the reach with a lag, so a moving plug trails slack
    // instead of pulling the cable into a straight rod.
    const ideal = restLength(reach)
    this.rope.length += (ideal - this.rope.length) * 0.14
    this.rope.length = Math.max(this.rope.length, reach + 4)
    return stepRope(this.rope, this.ends[0], this.ends[1])
  }

  private draw(now: number) {
    const rope = this.rope
    // The cable stops inside each plug's boot, so the pin shows on its own.
    const trim = Math.min(PLUG_OVERLAP / Math.max(rope.length, 1), 0.2)
    const path = ropePath(rope, trim, 1 - trim)
    for (const stroke of this.nodes.strokes) stroke.setAttribute('d', path)

    const last = rope.count - 1
    const leave = Math.atan2(rope.y[2] - rope.y[0], rope.x[2] - rope.x[0])
    const arrive = Math.atan2(
      rope.y[last - 2] - rope.y[last],
      rope.x[last - 2] - rope.x[last]
    )
    this.nodes.plugs[0].setAttribute(
      'transform',
      `translate(${rope.x[0].toFixed(1)} ${rope.y[0].toFixed(1)}) rotate(${((leave * 180) / Math.PI).toFixed(1)})`
    )
    this.nodes.plugs[1].setAttribute(
      'transform',
      `translate(${rope.x[last].toFixed(1)} ${rope.y[last].toFixed(1)}) rotate(${((arrive * 180) / Math.PI).toFixed(1)})`
    )

    this.pulses = this.pulses.filter(
      (pulse) => now - pulse.start < pulse.duration
    )
    this.nodes.pulses.forEach((node, index) => {
      const pulse = this.pulses[index]
      if (!pulse) {
        node.setAttribute('d', '')
        return
      }
      const progress = Math.max(0, (now - pulse.start) / pulse.duration)
      const at = pulse.direction === 1 ? progress : 1 - progress
      node.setAttribute(
        'd',
        ropePath(rope, at - PULSE_SPAN / 2, at + PULSE_SPAN / 2)
      )
      node.style.opacity = Math.sin(Math.PI * progress).toFixed(2)
    })
  }
}
