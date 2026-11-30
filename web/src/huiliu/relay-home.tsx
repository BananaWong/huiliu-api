/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { Link } from '@tanstack/react-router'
import { Box, Cable, KeyRound, TerminalSquare } from 'lucide-react'
import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Footer } from '@/components/layout/components/footer'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useStatus } from '@/hooks/use-status'
import { useTopNavLinks } from '@/hooks/use-top-nav-links'

import { RelayRoutingDemo } from './relay-routing-demo'

function QuickstartCode(props: { baseUrl: string }) {
  const { t } = useTranslation()
  const modelsUrl = `${props.baseUrl}/models`
  const shellUrl = modelsUrl.replaceAll("'", "'\\''")
  const examples = [
    {
      name: 'cURL',
      body: `curl -fsS '${shellUrl}' \\\n  -H "Authorization: Bearer $RELAY_API_KEY"`,
    },
    {
      name: 'Python',
      body: `import os\nfrom openai import OpenAI\n\nclient = OpenAI(\n    base_url=${JSON.stringify(props.baseUrl)},\n    api_key=os.environ["RELAY_API_KEY"],\n)\nprint(client.models.list())`,
    },
    {
      name: 'Node.js',
      body: `const response = await fetch(\n  ${JSON.stringify(modelsUrl)},\n  { headers: {\n    Authorization: \`Bearer \${process.env.RELAY_API_KEY}\`,\n  } },\n)\nif (!response.ok) throw new Error(\`HTTP \${response.status}\`)\nconsole.log(await response.json())`,
    },
  ]

  return (
    <Tabs defaultValue='Python' className='relay-code'>
      <div className='relay-code-header'>
        <code>
          <span>GET</span> /v1/models
        </code>
        <TabsList aria-label={t('Code examples')}>
          {examples.map((example) => (
            <TabsTrigger key={example.name} value={example.name}>
              {example.name}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {examples.map((example) => (
        <TabsContent
          key={example.name}
          value={example.name}
          className='relay-code-body'
        >
          <pre tabIndex={0}>
            <code>{example.body}</code>
          </pre>
          <CopyButton value={example.body} aria-label={t('Copy code')} />
        </TabsContent>
      ))}
      <p className='relay-code-note'>
        {t('Set RELAY_API_KEY to a key you created in the console.')}
      </p>
    </Tabs>
  )
}

export function RelayHome(props: { isAuthenticated: boolean }) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const navLinks = useTopNavLinks()
  const configuredUrl = status?.server_address
  const url =
    typeof configuredUrl === 'string' && configuredUrl.trim()
      ? configuredUrl.trim()
      : window.location.origin
  const base = url.replace(/\/+$/, '')
  const baseUrl = base.endsWith('/v1') ? base : `${base}/v1`
  const canRegister =
    status?.register_enabled === true && !status.self_use_mode_enabled
  const pricingEnabled = navLinks.some((link) => link.href === '/pricing')
  const endpoints = [
    {
      method: 'POST',
      path: '/v1/chat/completions',
      use: t('Chat with streaming support'),
    },
    {
      method: 'POST',
      path: '/v1/images/generations',
      use: t('Generate images from text'),
    },
    {
      method: 'GET',
      path: '/v1/models',
      use: t('List models available to your key'),
    },
    {
      method: 'POST',
      path: '/v1beta/models/{model}:generateContent',
      use: t('Gemini native format'),
    },
  ]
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
        <section className='relay-intro' aria-labelledby='relay-title'>
          <div className='relay-width relay-hero'>
            <div className='relay-hero-copy'>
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
                <Button
                  size='lg'
                  variant='outline'
                  render={<Link to='/' hash='relay-quickstart' />}
                >
                  {t('View API examples')}
                </Button>
              </div>
              <div className='relay-endpoint'>
                <Cable aria-hidden='true' />
                <div>
                  <span>{t('API Base URL')}</span>
                  <code>{baseUrl}</code>
                </div>
                <CopyButton
                  value={baseUrl}
                  variant='outline'
                  size='sm'
                  aria-label={t('Copy API URL')}
                >
                  {t('Copy')}
                </CopyButton>
              </div>
            </div>
            <RelayRoutingDemo />
          </div>
        </section>

        <section
          id='relay-quickstart'
          className='relay-width relay-quickstart'
          aria-labelledby='relay-quickstart-title'
        >
          <div className='relay-quickstart-copy'>
            <h2 id='relay-quickstart-title'>{t('Make your first request')}</h2>
            <ol className='relay-steps'>
              <li>
                <KeyRound aria-hidden='true' />
                <span>{t('Create an API key in the console.')}</span>
              </li>
              <li>
                <TerminalSquare aria-hidden='true' />
                <span>
                  {t('Run the example to list the models your key can access.')}
                </span>
              </li>
              <li>
                <Box aria-hidden='true' />
                <span>
                  {t('Use a model ID from the response in your next request.')}
                </span>
              </li>
            </ol>
            {pricingEnabled && (
              <Button
                className='mt-4 px-0'
                variant='link'
                render={<Link to='/pricing' />}
              >
                {t('Model Square')}
              </Button>
            )}
          </div>
          <QuickstartCode baseUrl={baseUrl} />
        </section>

        <section
          className='relay-width relay-reference'
          aria-labelledby='relay-reference-title'
        >
          <h2 id='relay-reference-title'>{t('Common API endpoints')}</h2>
          <ul className='relay-endpoint-list'>
            {endpoints.map((endpoint) => (
              <li key={endpoint.path}>
                <code className='relay-http-method'>{endpoint.method}</code>
                <code>
                  {endpoint.path.split(/(?=\/|:)/).map((part, index) => (
                    <Fragment key={part}>
                      {index > 0 && <wbr />}
                      {part}
                    </Fragment>
                  ))}
                </code>
                <span>{endpoint.use}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer className='relay-footer' columns={[]} showTagline={false} />
    </>
  )
}
