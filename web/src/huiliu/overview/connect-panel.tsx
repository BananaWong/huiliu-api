/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Button } from '@/components/ui/button'
import { fetchTokenKey, getApiKeys } from '@/features/keys/api'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { useStatus } from '@/hooks/use-status'
import { handleServerError } from '@/lib/handle-server-error'
import { requireServerSuccess } from '@/lib/server-error-message'
import { useAuthStore } from '@/stores/auth-store'

import { requestSample } from '../patch-samples'

type ConnectPanelProps = {
  /** A model this account can call, used in the sample request. */
  model?: string
}

function fullKey(key: string): string {
  return key.startsWith('sk-') ? key : `sk-${key}`
}

/**
 * Everything needed to make a request: the address, a key and a sample. An
 * account without a key sees the two things to do first.
 */
export function ConnectPanel(props: ConnectPanelProps) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const balance = useAuthStore((state) => Number(state.auth.user?.quota ?? 0))
  const clipboard = useCopyToClipboard()
  const [fetching, setFetching] = useState(false)

  const keys = useQuery({
    queryKey: ['huiliu', 'overview', 'keys'],
    queryFn: async () =>
      requireServerSuccess(await getApiKeys({ p: 1, size: 10 })),
    staleTime: 30 * 1000,
  })

  const configured = status?.server_address
  const address =
    typeof configured === 'string' && configured.trim()
      ? configured.trim()
      : window.location.origin
  const origin = address.replace(/\/+$/, '').replace(/\/v1$/, '')
  const baseUrl = `${origin}/v1`
  const items = keys.data?.data?.items ?? []
  const total = keys.data?.data?.total ?? items.length
  const key = items.find((item) => item.status === 1) ?? items[0]
  let sample = requestSample('curl', 'chat', origin)
  if (props.model) sample = sample.replaceAll('your-model-id', props.model)

  const copyKey = async () => {
    if (!key || fetching) return
    setFetching(true)
    try {
      const result = requireServerSuccess(await fetchTokenKey(key.id))
      if (result.data?.key) {
        await clipboard.copyToClipboard(fullKey(result.data.key))
      }
    } catch (error) {
      handleServerError(error)
    } finally {
      setFetching(false)
    }
  }

  if (keys.isSuccess && !key) {
    return (
      <section className='relay-panel' aria-labelledby='relay-connect-title'>
        <h3 id='relay-connect-title'>{t('Connect to the API')}</h3>
        <ol className='relay-first-steps'>
          <li>
            <p>{t('Create an API key in the console.')}</p>
            <Button
              size='sm'
              nativeButton={false}
              role='link'
              render={<Link to='/keys' />}
            >
              {t('Create API Key')}
            </Button>
          </li>
          {balance <= 0 && (
            <li>
              <p>{t('Add balance before the first request.')}</p>
              <Button
                size='sm'
                variant='outline'
                nativeButton={false}
                role='link'
                render={<Link to='/wallet' />}
              >
                {t('Wallet')}
              </Button>
            </li>
          )}
        </ol>
      </section>
    )
  }

  return (
    <section className='relay-panel' aria-labelledby='relay-connect-title'>
      <h3 id='relay-connect-title'>{t('Connect to the API')}</h3>
      <dl className='relay-facts'>
        <div>
          <dt>{t('API Base URL')}</dt>
          <dd>
            <code>{baseUrl}</code>
            <CopyButton
              value={baseUrl}
              size='sm'
              aria-label={t('Copy API URL')}
            >
              {t('Copy')}
            </CopyButton>
          </dd>
        </div>
        <div>
          <dt>{t('API Keys')}</dt>
          <dd>
            {key ? (
              <>
                <span className='relay-fact-name'>{key.name}</span>
                <code>{fullKey(key.key)}</code>
                <Button
                  size='sm'
                  variant='ghost'
                  disabled={fetching}
                  onClick={() => void copyKey()}
                >
                  {t('Copy')}
                </Button>
              </>
            ) : (
              <span className='relay-fact-wait'>{t('Loading...')}</span>
            )}
            <Link to='/keys' className='relay-fact-more'>
              {t('{{number}} in total', { number: total })}
            </Link>
          </dd>
        </div>
      </dl>
      <div className='relay-sample'>
        <pre tabIndex={0}>
          <code>{sample}</code>
        </pre>
        <CopyButton
          value={sample}
          size='sm'
          aria-label={t('Copy the sample request')}
        >
          {t('Copy')}
        </CopyButton>
      </div>
    </section>
  )
}
