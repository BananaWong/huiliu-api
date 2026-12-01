/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { describe, expect, it } from 'vitest'

import { hourlySpend } from '../hourly-spend'

const END = 1_800_000_000

describe('hourlySpend', () => {
  it('returns 24 empty hours when nothing was spent', () => {
    expect(hourlySpend([], END)).toEqual(Array.from({ length: 24 }, () => 0))
  })

  it('puts the most recent hour last and adds up entries of the same hour', () => {
    const hours = hourlySpend(
      [
        { created_at: END - 60, quota: 5 },
        { created_at: END - 120, quota: 7 },
        { created_at: END - 3600 * 23 - 10, quota: 3 },
      ],
      END
    )

    expect(hours[23]).toBe(12)
    expect(hours[0]).toBe(3)
    expect(hours.slice(1, 23).every((value) => value === 0)).toBe(true)
  })

  it('ignores entries outside the last 24 hours and entries without a quota', () => {
    const hours = hourlySpend(
      [
        { created_at: END - 3600 * 24 - 1, quota: 9 },
        { created_at: END + 5, quota: 9 },
        { created_at: END - 30 },
      ],
      END
    )

    expect(hours.reduce((sum, value) => sum + value, 0)).toBe(0)
  })
})
