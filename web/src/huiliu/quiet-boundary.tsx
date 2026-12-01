/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { Component, type ReactNode } from 'react'

type QuietBoundaryProps = {
  children: ReactNode
}

/**
 * Keeps decoration from taking the page down: if anything inside throws while
 * rendering, it is left out and the rest of the page carries on.
 */
export class QuietBoundary extends Component<
  QuietBoundaryProps,
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
