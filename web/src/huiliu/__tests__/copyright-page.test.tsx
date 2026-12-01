/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { CopyrightColophon } from '../copyright-page'

function show(version = 'huiliu-20261130-cc589ee') {
  render(<CopyrightColophon version={version} systemName='Relay' year={2026} />)
}

describe('Copyright & licenses page', () => {
  it('shows the upstream attribution sentence word for word', () => {
    show()

    expect(
      screen.getByText(
        'Frontend design and development by New API contributors.'
      )
    ).toBeVisible()
  })

  it('links to the upstream project and keeps its copyright line', () => {
    show()

    expect(
      screen.getByRole('link', { name: 'github.com/QuantumNous/new-api' })
    ).toHaveAttribute('href', 'https://github.com/QuantumNous/new-api')
    expect(
      screen.getByText('Copyright (c) QuantumNous and contributors.')
    ).toBeVisible()
  })

  it('names the license, links to its text and says there is no warranty', () => {
    show()

    expect(
      screen.getByRole('link', {
        name: 'GNU Affero General Public License v3.0',
      })
    ).toHaveAttribute(
      'href',
      'https://github.com/BananaWong/huiliu-api/blob/huiliu/main/LICENSE'
    )
    expect(
      screen.getByText(
        'The software is provided under this license, without warranty of any kind.'
      )
    ).toBeVisible()
  })

  it('links the source to the commit of the running build', () => {
    show('huiliu-20261130-cc589ee')

    expect(
      screen.getByRole('link', { name: 'github.com/BananaWong/huiliu-api' })
    ).toHaveAttribute(
      'href',
      'https://github.com/BananaWong/huiliu-api/tree/cc589ee'
    )
    expect(screen.getByText('huiliu-20261130-cc589ee')).toBeVisible()
  })

  it('links to the repository when the version names no commit', () => {
    show('')

    expect(
      screen.getByRole('link', { name: 'github.com/BananaWong/huiliu-api' })
    ).toHaveAttribute('href', 'https://github.com/BananaWong/huiliu-api')
    expect(screen.queryByText(/Running build/)).not.toBeInTheDocument()
  })

  it('links to the list of changes, the NOTICE file and the third-party licenses', () => {
    show()

    const base = 'https://github.com/BananaWong/huiliu-api/blob/huiliu/main'
    expect(
      screen.getByRole('link', { name: 'HUILIU_CHANGES.md' })
    ).toHaveAttribute('href', `${base}/HUILIU_CHANGES.md`)
    expect(screen.getByRole('link', { name: 'NOTICE' })).toHaveAttribute(
      'href',
      `${base}/NOTICE`
    )
    expect(
      screen.getByRole('link', { name: 'THIRD-PARTY-LICENSES.md' })
    ).toHaveAttribute('href', `${base}/THIRD-PARTY-LICENSES.md`)
  })
})
