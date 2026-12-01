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
import userEvent from '@testing-library/user-event'
import type { ComponentType } from 'react'
import { expect, test } from 'vitest'

import { ForbiddenError } from '../forbidden'
import { GeneralError } from '../general-error'
import { MaintenanceError } from '../maintenance-error'
import { NotFoundError } from '../not-found-error'
import { UnauthorisedError } from '../unauthorized-error'

function showAt(path: string, Page: ComponentType) {
  const root = createRootRoute()
  const page = (route: string, Component: ComponentType) =>
    createRoute({
      getParentRoute: () => root,
      path: route,
      component: () => <Component />,
    })
  const router = createRouter({
    routeTree: root.addChildren([
      page('/', () => <p>Home page</p>),
      page('/sign-in', () => <p>Sign-in page</p>),
      page('/broken/link', Page),
    ]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(<RouterProvider router={router} />)
}

test('an unknown address says what is wrong, names the address and leads home', async () => {
  const user = userEvent.setup()
  showAt('/broken/link', NotFoundError)

  expect(
    await screen.findByRole('heading', {
      name: 'This address is not connected to a page',
    })
  ).toBeVisible()
  expect(screen.getByText('404')).toBeVisible()
  expect(screen.getByText('/broken/link')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute(
    'href',
    '/'
  )

  await user.click(screen.getByRole('button', { name: 'Back to Home' }))
  expect(await screen.findByText('Home page')).toBeVisible()
})

test('a page that needs a session offers sign-in', async () => {
  const user = userEvent.setup()
  showAt('/broken/link', UnauthorisedError)

  expect(
    await screen.findByRole('heading', { name: 'Sign in to open this page' })
  ).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(await screen.findByText('Sign-in page')).toBeVisible()
})

test.each([
  ['403', ForbiddenError, 'This account cannot open this page'],
  ['503', MaintenanceError, 'The site is under maintenance'],
] as const)(
  'the %s page states the problem in its heading',
  async (code, Page, heading) => {
    showAt('/broken/link', Page)

    expect(await screen.findByRole('heading', { name: heading })).toBeVisible()
    expect(screen.getByText(code)).toBeVisible()
  }
)

test.each([
  ['not found', NotFoundError],
  ['unauthorised', UnauthorisedError],
  ['forbidden', ForbiddenError],
  ['general', GeneralError],
  ['maintenance', MaintenanceError],
] as const)(
  'the %s page links nowhere outside this site',
  async (_name, Page) => {
    showAt('/broken/link', Page)

    await screen.findByRole('heading')
    for (const link of screen.queryAllByRole('link')) {
      expect(link.getAttribute('href')).toMatch(/^\//)
    }
  }
)
