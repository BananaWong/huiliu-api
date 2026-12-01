/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'

import { useFilters } from '../hooks/use-filters'

function ViewProbe() {
  const filters = useFilters([])
  return <p>view: {filters.viewMode}</p>
}

function openPricing(address: string) {
  const root = createRootRoute()
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({
        getParentRoute: () => root,
        path: 'pricing/',
        component: ViewProbe,
      }),
    ]),
    history: createMemoryHistory({ initialEntries: [address] }),
  })
  render(<RouterProvider router={router} />)
}

// huiliu: the price table is the default view of Models & prices.
test('the price list opens as a table when the address names no view', async () => {
  openPricing('/pricing')

  expect(await screen.findByText('view: table')).toBeVisible()
})

test('the price list opens as cards when the address asks for them', async () => {
  openPricing('/pricing?view=card')

  expect(await screen.findByText('view: card')).toBeVisible()
})
