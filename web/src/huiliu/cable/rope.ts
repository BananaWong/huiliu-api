/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/

/**
 * A hanging cable as a chain of points (Verlet integration). The first and
 * last points are pinned to the two plugs; everything between them falls
 * under gravity and is pulled back to a fixed total length, which is what
 * produces the sag.
 */
export type Point = { x: number; y: number }

export type Rope = {
  count: number
  x: Float32Array
  y: Float32Array
  px: Float32Array
  py: Float32Array
  length: number
}

const GRAVITY = 0.55
const DAMPING = 0.975
const ITERATIONS = 14

/** Cable length for two plugs `distance` apart: the extra is the slack that sags. */
export function restLength(distance: number): number {
  return distance + Math.min(Math.max(distance * 0.1, 24), 72)
}

export function createRope(a: Point, b: Point, count = 24): Rope {
  const rope: Rope = {
    count,
    x: new Float32Array(count),
    y: new Float32Array(count),
    px: new Float32Array(count),
    py: new Float32Array(count),
    length: restLength(Math.hypot(b.x - a.x, b.y - a.y)),
  }
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1)
    rope.x[i] = a.x + (b.x - a.x) * t
    rope.y[i] = a.y + (b.y - a.y) * t
    rope.px[i] = rope.x[i]
    rope.py[i] = rope.y[i]
  }
  return rope
}

/**
 * Advances the cable by one 60 Hz step with its ends held at `a` and `b`.
 * With `b` null the far end is loose and swings from `a` like a pendulum.
 * Returns how far the fastest point moved, so callers can tell when it rests.
 */
export function stepRope(rope: Rope, a: Point, b: Point | null): number {
  const last = rope.count - 1
  const free = b ? last - 1 : last
  const startX = Float32Array.from(rope.x)
  const startY = Float32Array.from(rope.y)

  for (let i = 1; i <= free; i++) {
    const vx = (rope.x[i] - rope.px[i]) * DAMPING
    const vy = (rope.y[i] - rope.py[i]) * DAMPING
    rope.px[i] = rope.x[i]
    rope.py[i] = rope.y[i]
    rope.x[i] += vx
    rope.y[i] += vy + GRAVITY
  }

  const segment = rope.length / last
  for (let pass = 0; pass < ITERATIONS; pass++) {
    rope.x[0] = a.x
    rope.y[0] = a.y
    if (b) {
      rope.x[last] = b.x
      rope.y[last] = b.y
    }
    for (let i = 0; i < last; i++) {
      const dx = rope.x[i + 1] - rope.x[i]
      const dy = rope.y[i + 1] - rope.y[i]
      const distance = Math.hypot(dx, dy) || 0.0001
      const pull = (distance - segment) / distance / 2
      rope.x[i] += dx * pull
      rope.y[i] += dy * pull
      rope.x[i + 1] -= dx * pull
      rope.y[i + 1] -= dy * pull
    }
  }
  rope.x[0] = a.x
  rope.y[0] = a.y
  if (b) {
    rope.x[last] = b.x
    rope.y[last] = b.y
  }

  let moved = 0
  for (let i = 1; i <= free; i++) {
    moved = Math.max(
      moved,
      Math.hypot(rope.x[i] - startX[i], rope.y[i] - startY[i])
    )
  }
  return moved
}

/** Lets the cable fall to rest without showing the motion (reduced motion, resize, first paint). */
export function settleRope(rope: Rope, a: Point, b: Point, maxSteps = 360) {
  rope.length = restLength(Math.hypot(b.x - a.x, b.y - a.y))
  for (let step = 0; step < maxSteps; step++) {
    if (stepRope(rope, a, b) < 0.02 && step > 8) break
  }
  rope.px.set(rope.x)
  rope.py.set(rope.y)
}

/**
 * Lays the cable out from `a` towards `towards` with a fixed `length`. With
 * no direction it hangs straight down, which is where a loose cable rests.
 */
export function hangRope(
  rope: Rope,
  a: Point,
  length: number,
  towards?: Point
) {
  const reach = towards ? Math.hypot(towards.x - a.x, towards.y - a.y) : 0
  const ux = towards && reach > 0 ? (towards.x - a.x) / reach : 0
  const uy = towards && reach > 0 ? (towards.y - a.y) / reach : 1
  rope.length = length
  for (let i = 0; i < rope.count; i++) {
    const along = (length * i) / (rope.count - 1)
    rope.x[i] = a.x + ux * along
    rope.y[i] = a.y + uy * along
  }
  rope.px.set(rope.x)
  rope.py.set(rope.y)
}

/** Nudges the cable where the pointer brushes it. Returns whether anything was touched. */
export function pushRope(
  rope: Rope,
  at: Point,
  delta: Point,
  radius: number
): boolean {
  let touched = false
  for (let i = 1; i < rope.count - 1; i++) {
    const distance = Math.hypot(rope.x[i] - at.x, rope.y[i] - at.y)
    if (distance > radius) continue
    const weight = (1 - distance / radius) * 0.55
    rope.px[i] -= delta.x * weight
    rope.py[i] -= delta.y * weight
    touched = true
  }
  return touched
}

/** Gives the whole cable a shove, as when the panel it hangs from is moved. */
export function joltRope(rope: Rope, delta: Point) {
  for (let i = 1; i < rope.count - 1; i++) {
    // The middle swings most; the ends are held by the plugs.
    const weight = Math.sin((Math.PI * i) / (rope.count - 1))
    rope.px[i] -= delta.x * weight
    rope.py[i] -= delta.y * weight
  }
}

/** Position at `t` (0 at the first plug, 1 at the second) along the cable. */
export function ropePointAt(rope: Rope, t: number): Point {
  const scaled = Math.min(Math.max(t, 0), 1) * (rope.count - 1)
  const index = Math.min(Math.floor(scaled), rope.count - 2)
  const mix = scaled - index
  return {
    x: rope.x[index] + (rope.x[index + 1] - rope.x[index]) * mix,
    y: rope.y[index] + (rope.y[index + 1] - rope.y[index]) * mix,
  }
}

/** SVG path for the part of the cable between `from` and `to` (both 0–1). */
export function ropePath(rope: Rope, from = 0, to = 1): string {
  const start = Math.min(Math.max(from, 0), 1)
  const end = Math.min(Math.max(to, start), 1)
  const steps = Math.max(2, Math.ceil((end - start) * (rope.count - 1)) + 1)
  const points: Point[] = []
  for (let i = 0; i < steps; i++) {
    points.push(ropePointAt(rope, start + ((end - start) * i) / (steps - 1)))
  }

  let path = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2
    const midY = (points[i].y + points[i + 1].y) / 2
    path += `Q${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`
  }
  const tail = points.at(-1) ?? points[0]
  return `${path}L${tail.x.toFixed(1)} ${tail.y.toFixed(1)}`
}
