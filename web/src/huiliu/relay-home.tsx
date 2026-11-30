/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Footer } from '@/components/layout/components/footer'
import { Button } from '@/components/ui/button'
import { useStatus } from '@/hooks/use-status'
import { useTopNavLinks } from '@/hooks/use-top-nav-links'

import { PatchBay } from './patch-bay'

export function RelayHome(props: { isAuthenticated: boolean }) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const navLinks = useTopNavLinks()
  const configuredUrl = status?.server_address
  const url =
    typeof configuredUrl === 'string' && configuredUrl.trim()
      ? configuredUrl.trim()
      : window.location.origin
  const origin = url.replace(/\/+$/, '').replace(/\/v1$/, '')
  const baseUrl = `${origin}/v1`
  const canRegister =
    status?.register_enabled === true && !status.self_use_mode_enabled
  const pricingEnabled = navLinks.some((link) => link.href === '/pricing')
  let nextRoute: '/sign-up' | '/sign-in' | '/keys' = canRegister
    ? '/sign-up'
    : '/sign-in'
  let startLabel = canRegister ? t('Create account') : t('Sign in')
  if (props.isAuthenticated) {
    nextRoute = '/keys'
    startLabel = t('API Keys')
  }

  return (
    <>
      <main id='content' className='relay-home'>
        <section className='relay-field' aria-labelledby='relay-title'>
          <div className='relay-width'>
            <div className='relay-lede'>
              <h1 id='relay-title'>
                <span>{t('One endpoint.')}</span>
                <span>{t('More models.')}</span>
              </h1>
              <p>
                {t(
                  'Connect with the OpenAI SDK you already use. Manage keys and see what each request costs in one console.'
                )}
              </p>
              <div className='relay-actions'>
                <Button
                  size='lg'
                  className='relay-start'
                  render={
                    <Link
                      to={nextRoute}
                      search={
                        nextRoute === '/sign-in'
                          ? { redirect: '/keys' }
                          : undefined
                      }
                    />
                  }
                >
                  {startLabel}
                </Button>
                <div className='relay-endpoint'>
                  <span>{t('API Base URL')}</span>
                  <code>{baseUrl}</code>
                  <CopyButton
                    value={baseUrl}
                    size='sm'
                    aria-label={t('Copy API URL')}
                  >
                    {t('Copy')}
                  </CopyButton>
                </div>
              </div>
            </div>
            <PatchBay origin={origin} />
          </div>
        </section>

        <section
          className='relay-width relay-start-here'
          aria-labelledby='relay-steps-title'
        >
          <h2 id='relay-steps-title'>{t('Make your first request')}</h2>
          <ol className='relay-steps'>
            <li>{t('Create an API key in the console.')}</li>
            <li>
              {t('Run the example to list the models your key can access.')}
            </li>
            <li>
              {t('Use a model ID from the response in your next request.')}
            </li>
          </ol>
          {pricingEnabled && (
            <Button
              className='px-0'
              variant='link'
              render={<Link to='/pricing' />}
            >
              {t('Model Square')}
            </Button>
          )}
        </section>
      </main>
      <Footer className='relay-footer' columns={[]} showTagline={false} />
    </>
  )
}
