/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { describe, expect, it } from 'vitest'

import {
  createRope,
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
