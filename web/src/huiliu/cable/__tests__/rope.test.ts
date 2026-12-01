/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { describe, expect, it } from 'vitest'

import {
  createRope,
  hangRope,
  joltRope,
  pushRope,
  restLength,
  ropePath,
  ropePointAt,
  settleRope,
  stepRope,
} from '../rope'

const A = { x: 40, y: 100 }
const B = { x: 640, y: 160 }

function polylineLength(rope: ReturnType<typeof createRope>): number {
  let total = 0
  for (let i = 1; i < rope.count; i++) {
    total += Math.hypot(rope.x[i] - rope.x[i - 1], rope.y[i] - rope.y[i - 1])
  }
  return total
}

describe('restLength', () => {
  it('adds slack in proportion to the distance, within fixed bounds', () => {
    expect(restLength(100)).toBe(124)
    expect(restLength(400)).toBe(440)
    expect(restLength(2000)).toBe(2072)
  })
})

describe('a cable left to settle', () => {
  it('stays on both plugs and hangs below them', () => {
    const rope = createRope(A, B)
    settleRope(rope, A, B)

    expect(ropePointAt(rope, 0)).toEqual(A)
    expect(ropePointAt(rope, 1)).toEqual(B)
    expect(Math.max(...rope.y)).toBeGreaterThan(Math.max(A.y, B.y) + 40)
  })

  it('keeps its rest length', () => {
    const rope = createRope(A, B)
    settleRope(rope, A, B)

    const expected = restLength(Math.hypot(B.x - A.x, B.y - A.y))
    expect(Math.abs(polylineLength(rope) - expected)).toBeLessThan(
      expected * 0.02
    )
  })

  it('comes to rest', () => {
    const rope = createRope(A, B)
    settleRope(rope, A, B)

    expect(stepRope(rope, A, B)).toBeLessThan(0.05)
  })

  it('follows a plug that moves', () => {
    const rope = createRope(A, B)
    settleRope(rope, A, B)
    const moved = { x: 300, y: 420 }
    settleRope(rope, A, moved)

    expect(ropePointAt(rope, 1)).toEqual(moved)
    expect(ropePointAt(rope, 0)).toEqual(A)
  })
})

describe('pushRope', () => {
  it('disturbs the cable only where the pointer touches it', () => {
    const rope = createRope(A, B)
    settleRope(rope, A, B)
    const middle = ropePointAt(rope, 0.5)

    expect(pushRope(rope, { x: 5000, y: 5000 }, { x: 9, y: 9 }, 26)).toBe(false)
    expect(stepRope(rope, A, B)).toBeLessThan(0.05)

    expect(pushRope(rope, middle, { x: 0, y: -30 }, 26)).toBe(true)
    expect(stepRope(rope, A, B)).toBeGreaterThan(1)
  })
})

describe('joltRope', () => {
  it('sets the cable swinging and lets it return to where it hung', () => {
    const rope = createRope(A, B)
    settleRope(rope, A, B)
    const lowest = Math.max(...rope.y)

    joltRope(rope, { x: 0, y: 5 })
    expect(stepRope(rope, A, B)).toBeGreaterThan(1)

    settleRope(rope, A, B)
    expect(ropePointAt(rope, 0)).toEqual(A)
    expect(ropePointAt(rope, 1)).toEqual(B)
    expect(Math.abs(Math.max(...rope.y) - lowest)).toBeLessThan(1)
  })
})

describe('ropePath', () => {
  it('starts and ends on the requested part of the cable', () => {
    const rope = createRope(A, B)
    settleRope(rope, A, B)
    const from = ropePointAt(rope, 0.25)
    const to = ropePointAt(rope, 0.5)

    const path = ropePath(rope, 0.25, 0.5)

    expect(path.startsWith(`M${from.x.toFixed(1)} ${from.y.toFixed(1)}`)).toBe(
      true
    )
    expect(path.endsWith(`L${to.x.toFixed(1)} ${to.y.toFixed(1)}`)).toBe(true)
  })

  it('clamps a part that runs past either plug', () => {
    const rope = createRope(A, B)

    expect(ropePath(rope, -0.5, 1.5)).toBe(ropePath(rope))
  })
})

describe('a cable with one end loose', () => {
  it('hangs straight down from its plug when nothing holds it out', () => {
    const rope = createRope(A, A)
    hangRope(rope, A, 300)

    const last = rope.count - 1
    expect(rope.x[last]).toBeCloseTo(A.x, 3)
    expect(rope.y[last]).toBeCloseTo(A.y + 300, 3)
    expect(polylineLength(rope)).toBeCloseTo(300, 1)
  })

  it('swings down from the side and comes to rest under its plug', () => {
    const rope = createRope(A, A)
    hangRope(rope, A, 300, { x: A.x + 300, y: A.y })
    for (let step = 0; step < 2400; step++) stepRope(rope, A, null)

    const last = rope.count - 1
    expect(rope.x[0]).toBe(A.x)
    expect(rope.y[0]).toBe(A.y)
    expect(Math.abs(rope.x[last] - A.x)).toBeLessThan(3)
    // Its own weight stretches it a few percent, no more.
    expect(rope.y[last]).toBeGreaterThan(A.y + 295)
    expect(rope.y[last]).toBeLessThan(A.y + 318)
  })

  it('stretches by no more than a tenth while the loose end falls', () => {
    const rope = createRope(A, A)
    hangRope(rope, A, 300, { x: A.x + 300, y: A.y })
    for (let step = 0; step < 40; step++) stepRope(rope, A, null)

    expect(polylineLength(rope)).toBeGreaterThan(295)
    expect(polylineLength(rope)).toBeLessThan(330)
  })
})
