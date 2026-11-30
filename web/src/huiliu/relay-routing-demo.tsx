/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import {
  ArrowRight,
  Check,
  Play,
  RadioTower,
  Server,
  TerminalSquare,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

type DemoState = 'idle' | 'running' | 'complete'

export function RelayRoutingDemo() {
  const { t } = useTranslation()
  const [state, setState] = useState<DemoState>('idle')
  const isRunning = state === 'running'
  const isComplete = state === 'complete'

  return (
    <figure className='relay-routing' data-state={state}>
      <img
        className='relay-routing-art'
        src='/banana-switch.webp'
        width={1200}
        height={675}
        alt=''
        fetchPriority='high'
      />
      <figcaption className='relay-routing-controls'>
        <ol className='relay-routing-steps' aria-label={t('Request path')}>
          <li>
            <TerminalSquare aria-hidden='true' />
            {t('Your application')}
          </li>
          <li>
            <RadioTower aria-hidden='true' />
            {t('Gateway')}
          </li>
          <li>
            <Server aria-hidden='true' />
            {t('Model')}
          </li>
        </ol>
        <div className='relay-routing-track' aria-hidden='true'>
          <div
            className='relay-routing-packet'
            onAnimationEnd={() => setState('complete')}
          />
        </div>
        <div className='relay-routing-action'>
          <div role='status' className='relay-routing-status'>
            {isComplete && <Check aria-hidden='true' />}
            <span>
              {isComplete
                ? t('Demo response received')
                : t('Routing demo only')}
            </span>
          </div>
          <Button
            type='button'
            variant='outline'
            size='sm'
            aria-disabled={isRunning}
            className='relay-routing-button'
            onClick={(event) => {
              if (isRunning) return
              const reduceMotion = window.matchMedia(
                '(prefers-reduced-motion: reduce)'
              ).matches
              setState(
                event.detail === 0 || reduceMotion ? 'complete' : 'running'
              )
            }}
          >
            {isComplete ? (
              <ArrowRight aria-hidden='true' />
            ) : (
              <Play aria-hidden='true' />
            )}
            {t('Send demo request')}
          </Button>
        </div>
      </figcaption>
    </figure>
  )
}
