/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { useSystemConfig } from '@/hooks/use-system-config'

import { HangingCable } from './cable/hanging-cable'
import { CopyrightLink } from './copyright-link'

type AuthShellProps = {
  children: React.ReactNode
}

function Brand(props: { className?: string }) {
  const { t } = useTranslation()
  const { systemName, logo, loading } = useSystemConfig()

  return (
    <Link
      to='/'
      className={`inline-flex items-center gap-2.5 transition-opacity hover:opacity-80 ${props.className ?? ''}`}
    >
      {loading ? (
        <Skeleton className='h-8 w-8 rounded-lg' />
      ) : (
        <img
          src={logo}
          alt={t('Logo')}
          className='h-8 w-8 rounded-lg object-cover'
        />
      )}
      {loading ? (
        <Skeleton className='h-5 w-24' />
      ) : (
        <span className='text-lg font-semibold tracking-tight'>
          {systemName}
        </span>
      )}
    </Link>
  )
}

/**
 * Two-column frame for the sign-in, sign-up, password and verification pages.
 * The forms themselves are unchanged upstream components rendered as children.
 */
export function AuthShell(props: AuthShellProps) {
  const { t } = useTranslation()
  const { systemName } = useSystemConfig()
  const year = new Date().getFullYear()

  return (
    <div className='bg-background grid min-h-svh lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'>
      <aside className='relay-auth-panel hidden lg:flex lg:flex-col lg:justify-between lg:gap-6 lg:p-10 xl:p-12'>
        <Brand />
        <HangingCable />
        <div className='max-w-md space-y-4'>
          <p className='relay-auth-panel-title'>
            {t('One key for leading AI models')}
          </p>
          <p className='text-muted-foreground text-base'>
            {t(
              'OpenAI-compatible API with usage-based billing. Every charge is listed in your logs.'
            )}
          </p>
        </div>
        <p className='text-muted-foreground flex flex-wrap gap-x-5 gap-y-1 text-sm'>
          <span>
            © {year} {systemName}
          </span>
          <CopyrightLink />
        </p>
      </aside>

      <main className='flex min-h-svh flex-col'>
        <div className='flex items-center justify-between px-4 py-4 sm:px-8 sm:py-6'>
          <Brand className='lg:invisible' />
          <Link
            to='/'
            className='text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors'
          >
            <ArrowLeft aria-hidden='true' className='h-4 w-4' />
            {t('Back to home')}
          </Link>
        </div>
        <div className='flex flex-1 items-center justify-center px-4 pb-12 sm:px-8'>
          <div className='relay-auth-form w-full max-w-[420px] space-y-2'>
            {props.children}
          </div>
        </div>
        <p className='text-muted-foreground px-4 pb-6 text-center text-sm lg:hidden'>
          <CopyrightLink />
        </p>
      </main>
    </div>
  )
}
