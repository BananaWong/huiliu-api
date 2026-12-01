/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { describe, expect, it } from 'vitest'

import type { NavGroup } from '@/components/layout/types'

import { arrangeRail } from '../rail-plan'

const TITLES = { account: 'Console', admin: 'Admin console' }

const chat: NavGroup = {
  id: 'chat',
  title: 'Chat',
  items: [
    { title: 'Playground', url: '/playground' },
    { title: 'Chat', type: 'chat-presets' },
  ],
}

const general: NavGroup = {
  id: 'general',
  title: 'General',
  items: [
    { title: 'Overview', url: '/dashboard/overview' },
    { title: 'Dashboard', url: '/dashboard/models' },
    { title: 'API Keys', url: '/keys' },
    { title: 'Usage Logs', url: '/usage-logs/common' },
  ],
}

const personal: NavGroup = {
  id: 'personal',
  title: 'Personal',
  items: [
    { title: 'Wallet', url: '/wallet' },
    { title: 'Something new', url: '/something-new' },
  ],
}

const admin: NavGroup = {
  id: 'admin',
  title: 'Admin',
  items: [
    { title: 'Channels', url: '/channels' },
    { title: 'Users', url: '/users' },
  ],
}

function titles(group: NavGroup | undefined): string[] {
  return (group?.items ?? []).map((item) => item.title)
}

describe('arrangeRail', () => {
  it('puts every account entry in one bank, what a caller needs first on top', () => {
    const banks = arrangeRail([chat, general, personal], TITLES)

    expect(banks).toHaveLength(1)
    expect(banks[0].title).toBe('Console')
    expect(titles(banks[0])).toEqual([
      'Overview',
      'API Keys',
      'Usage Logs',
      'Dashboard',
      'Wallet',
      'Playground',
      'Chat',
      'Something new',
    ])
  })

  it('keeps the admin entries in their own bank, in their own order', () => {
    const banks = arrangeRail([general, admin], TITLES)

    expect(banks.map((bank) => bank.title)).toEqual([
      'Console',
      'Admin console',
    ])
    expect(titles(banks[1])).toEqual(['Channels', 'Users'])
  })

  it('adds and removes nothing: the entries are the ones it was given', () => {
    const given = [chat, general, personal, admin]
    const banks = arrangeRail(given, TITLES)

    const before = given.flatMap((group) => group.items)
    const after = banks.flatMap((bank) => bank.items)
    expect(after).toHaveLength(before.length)
    for (const item of before) expect(after).toContain(item)
  })

  it('leaves out a bank that has no entries', () => {
    expect(arrangeRail([admin], TITLES).map((bank) => bank.id)).toEqual([
      'admin',
    ])
    expect(arrangeRail([], TITLES)).toEqual([])
  })
})
