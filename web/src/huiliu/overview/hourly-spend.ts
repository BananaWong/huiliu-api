/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import type { QuotaDataItem } from '@/features/dashboard/types'

const HOURS = 24

/** Quota spent in each of the last 24 hours, oldest first. */
export function hourlySpend(
  items: QuotaDataItem[],
  endTimestamp: number
): number[] {
  const hours = Array.from({ length: HOURS }, () => 0)
  for (const item of items) {
    const age = Math.floor((endTimestamp - item.created_at) / 3600)
    if (age < 0 || age >= HOURS) continue
    hours[HOURS - 1 - age] += Number(item.quota) || 0
  }
  return hours
}
