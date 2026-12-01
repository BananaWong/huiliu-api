/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { PublicLayout } from '@/components/layout'
import { ProjectAttribution } from '@/components/layout/components/footer'
import { useStatus } from '@/hooks/use-status'
import { useSystemConfig } from '@/hooks/use-system-config'

import {
  SOURCE_REPOSITORY,
  UPSTREAM_REPOSITORY,
  sourceUrlForVersion,
} from './source'

const SOURCE_FILE = `${SOURCE_REPOSITORY}/blob/huiliu/main`

function Entry(props: { label: string; children: ReactNode }) {
  return (
    <div className='relay-colophon-entry'>
      <dt>{props.label}</dt>
      <dd>{props.children}</dd>
    </div>
  )
}

function External(props: { href: string; children: ReactNode }) {
  return (
    <a href={props.href} target='_blank' rel='noopener noreferrer'>
      {props.children}
    </a>
  )
}

type CopyrightColophonProps = {
  /** Version of the running build, e.g. `huiliu-20261130-cc589ee`. */
  version: string
  systemName: string
  year: number
}

/**
 * The single place for everything about copyright and licensing: the upstream
 * attribution sentence and link (AGPL-3.0 section 7(b) terms in NOTICE), the
 * license and its no-warranty statement, and where to get the source of the
 * running build (section 13). The attribution sentence and the upstream
 * address are written here in code, not read from options or locale files.
 */
export function CopyrightColophon(props: CopyrightColophonProps) {
  const { t } = useTranslation()

  return (
    <article className='relay-colophon'>
      <header className='relay-catalog-header'>
        <h1 className='relay-catalog-title'>{t('Copyright & licenses')}</h1>
        <p className='relay-colophon-lede'>
          {t(
            'This site runs a modified version of the open-source project new-api. This page lists who holds the copyright, the license, and where to get the source code.'
          )}
        </p>
      </header>

      <dl className='relay-colophon-list'>
        <Entry label={t('Upstream project')}>
          <p>
            <External href={UPSTREAM_REPOSITORY}>
              {UPSTREAM_REPOSITORY.replace('https://', '')}
            </External>
          </p>
          <p lang='en'>Copyright (c) QuantumNous and contributors.</p>
        </Entry>

        <Entry label={t('Attribution')}>
          <p lang='en'>
            Frontend design and development by New API contributors.
          </p>
          <p>
            <ProjectAttribution currentYear={props.year} inline />
          </p>
        </Entry>

        <Entry label={t('License')}>
          <p>
            <External href={`${SOURCE_FILE}/LICENSE`}>
              GNU Affero General Public License v3.0
            </External>
          </p>
          <p>
            {t(
              'The software is provided under this license, without warranty of any kind.'
            )}
          </p>
        </Entry>

        <Entry label={t('Source code of this site')}>
          <p>
            <External href={sourceUrlForVersion(props.version)}>
              {SOURCE_REPOSITORY.replace('https://', '')}
            </External>
          </p>
          {props.version && (
            <p>
              {t('Running build')}: <code>{props.version}</code>
            </p>
          )}
        </Entry>

        <Entry label={t('Changes from upstream')}>
          <p>
            <External href={`${SOURCE_FILE}/HUILIU_CHANGES.md`}>
              HUILIU_CHANGES.md
            </External>
          </p>
          <p>{t('Every modification made for this site, listed by date.')}</p>
        </Entry>

        <Entry label={t('Additional terms and third-party notices')}>
          <p>
            <External href={`${SOURCE_FILE}/NOTICE`}>NOTICE</External>
          </p>
          <p>
            <External href={`${SOURCE_FILE}/THIRD-PARTY-LICENSES.md`}>
              THIRD-PARTY-LICENSES.md
            </External>
          </p>
        </Entry>

        <Entry label={t('Fonts')}>
          <p>
            {t(
              'Public Sans, Martian Mono and Lora are used under the SIL Open Font License 1.1.'
            )}
          </p>
        </Entry>

        <Entry label={t('This site')}>
          <p>
            © {props.year} {props.systemName}
          </p>
          <p>
            {t(
              'The site name, logo and page copy belong to the operator of this site.'
            )}
          </p>
        </Entry>
      </dl>
    </article>
  )
}

/** The Copyright & licenses page (`/copyright`), open to everyone. */
export function CopyrightPage() {
  const { status } = useStatus()
  const { systemName } = useSystemConfig()

  return (
    <PublicLayout>
      <CopyrightColophon
        version={typeof status?.version === 'string' ? status.version : ''}
        systemName={systemName}
        year={new Date().getFullYear()}
      />
    </PublicLayout>
  )
}
