/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type FaultPageProps = {
  /** HTTP status, shown large. Left out when there is no real status. */
  code?: string | number
  title: string
  detail: ReactNode
  actions?: ReactNode
  /** Replaces the still drawing, e.g. with the cable that can be dragged. */
  scene?: ReactNode
  className?: string
}

/**
 * The cable out of its socket, as a still drawing. It has no state and loads
 * nothing, so the page shown when something has already failed cannot fail
 * for the same reason.
 */
function UnpluggedCable() {
  return (
    <div className='relay-fault-still' aria-hidden='true'>
      <svg viewBox='0 0 420 360' className='relay-cable'>
        <circle className='relay-fault-hole' cx='66' cy='253' r='12' />
        <path
          className='relay-cable-shadow'
          d='M420 36C330 40 268 96 250 178 238 232 214 262 176 268'
        />
        <path
          className='relay-cable-under'
          d='M420 36C330 40 268 96 250 178 238 232 214 262 176 268'
        />
        <path
          className='relay-cable-body'
          d='M420 36C330 40 268 96 250 178 238 232 214 262 176 268'
        />
        <path
          className='relay-cable-light'
          d='M420 36C330 40 268 96 250 178 238 232 214 262 176 268'
        />
        <g
          className='relay-fault-plug'
          transform='translate(132 262) rotate(8)'
        >
          <rect
            className='relay-plug-pin'
            x='-5'
            y='-4.5'
            width='14'
            height='9'
            rx='2'
          />
          <rect
            className='relay-plug-boot'
            x='6'
            y='-11'
            width='38'
            height='22'
            rx='8'
          />
          <path className='relay-plug-ridge' d='M18 -6V6M24 -6V6M30 -6V6' />
        </g>
      </svg>
    </div>
  )
}

/**
 * Frame of every error page: the blue field, what happened in one line, what
 * to do next, and the cable out of its socket.
 */
export function FaultPage(props: FaultPageProps) {
  return (
    <div className={cn('relay-field relay-fault h-svh', props.className)}>
      <div className='relay-width relay-fault-grid'>
        <div className='relay-fault-copy'>
          {props.code !== undefined && (
            <p className='relay-fault-code'>{props.code}</p>
          )}
          <h1>{props.title}</h1>
          <p className='relay-fault-detail'>{props.detail}</p>
          {props.actions && (
            <div className='relay-fault-actions'>{props.actions}</div>
          )}
        </div>
        <div className='relay-fault-art'>
          {props.scene ?? <UnpluggedCable />}
        </div>
      </div>
    </div>
  )
}
