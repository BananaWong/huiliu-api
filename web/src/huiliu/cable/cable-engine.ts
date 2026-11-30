/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import {
  createRope,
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

const STEP_MS = 1000 / 60
const PULSE_SPAN = 0.07

/**
 * Drives one cable: holds the physics state, writes the SVG attributes each
 * frame and stops its own loop once the cable hangs still.
 */
export class CableEngine {
  private rope: Rope
  private ends: [Point, Point]
  private targets: [Point, Point]
  private held: [boolean, boolean] = [false, false]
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
    this.targets = [{ ...a }, { ...b }]
    if (instant || this.reduced) {
      this.ends = [{ ...a }, { ...b }]
      this.held = [false, false]
      settleRope(this.rope, a, b)
      this.draw(performance.now())
      return
    }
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
    this.ends[end] = { ...at }
    if (this.reduced) {
      settleRope(this.rope, this.ends[0], this.ends[1], 90)
      this.draw(performance.now())
      return
    }
    this.wake()
  }

  /** The pointer lets go: the plug returns to its socket. */
  release(end: CableEnd) {
    this.held[end] = false
    if (this.reduced) {
      this.place(this.targets[0], this.targets[1], true)
      return
    }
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

    const flying =
      Math.hypot(
        this.ends[0].x - this.targets[0].x,
        this.ends[0].y - this.targets[0].y
      ) +
        Math.hypot(
          this.ends[1].x - this.targets[1].x,
          this.ends[1].y - this.targets[1].y
        ) >
      0.01
    const busy =
      this.held[0] || this.held[1] || flying || this.pulses.length > 0
    this.still = moved < 0.04 && !busy ? this.still + 1 : 0
    if (this.still < 24 && this.visible) {
      this.frame = requestAnimationFrame(this.tick)
    }
  }

  private advance(): number {
    for (const end of [0, 1] as const) {
      if (this.held[end]) continue
      const at = this.ends[end]
      const target = this.targets[end]
      at.x += (target.x - at.x) * 0.2
      at.y += (target.y - at.y) * 0.2
      if (Math.hypot(target.x - at.x, target.y - at.y) < 0.3) {
        at.x = target.x
        at.y = target.y
      }
    }
    const reach = Math.hypot(
      this.ends[1].x - this.ends[0].x,
      this.ends[1].y - this.ends[0].y
    )
    this.rope.length += (restLength(reach) - this.rope.length) * 0.25
    return stepRope(this.rope, this.ends[0], this.ends[1])
  }

  private draw(now: number) {
    const rope = this.rope
    const path = ropePath(rope)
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
