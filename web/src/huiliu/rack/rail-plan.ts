/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import type { NavGroup, NavItem } from '@/components/layout/types'

const ADMIN_GROUP_ID = 'admin'

/** Order of the account jacks: what a caller needs first comes first. */
const ACCOUNT_ORDER = [
  '/dashboard/overview',
  '/keys',
  '/usage-logs/common',
  '/model-status',
  '/dashboard/models',
  '/usage-logs/audit',
  '/usage-logs/task',
  '/wallet',
  '/profile',
  '/security',
  '/playground',
]

function rank(item: NavItem): number {
  const position = ACCOUNT_ORDER.indexOf(String(item.url ?? ''))
  return position < 0 ? ACCOUNT_ORDER.length : position
}

/**
 * Arranges the root navigation for the rail: every account entry in one bank,
 * in a fixed order, and the admin entries in a second bank. The groups arrive
 * already filtered by role and by the sidebar settings; nothing is added or
 * removed here, and entries this file does not know keep their place at the end.
 */
export function arrangeRail(
  groups: NavGroup[],
  titles: { account: string; admin: string }
): NavGroup[] {
  const accountItems = groups
    .filter((group) => group.id !== ADMIN_GROUP_ID)
    .flatMap((group) => group.items)
    .map((item, index) => ({ item, index }))
    .sort((a, b) => rank(a.item) - rank(b.item) || a.index - b.index)
    .map((entry) => entry.item)
  const adminItems = groups
    .filter((group) => group.id === ADMIN_GROUP_ID)
    .flatMap((group) => group.items)

  const banks: NavGroup[] = [
    { id: 'account', title: titles.account, items: accountItems },
    { id: ADMIN_GROUP_ID, title: titles.admin, items: adminItems },
  ]
  return banks.filter((bank) => bank.items.length > 0)
}
