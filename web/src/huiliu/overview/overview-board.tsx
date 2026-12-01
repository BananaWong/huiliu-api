/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { SectionPageLayout } from '@/components/layout'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getUptimeStatus } from '@/features/dashboard/api'
import { AnnouncementsPanel } from '@/features/dashboard/components/overview/announcements-panel'
import { ApiInfoPanel } from '@/features/dashboard/components/overview/api-info-panel'
import { FAQPanel } from '@/features/dashboard/components/overview/faq-panel'
import { UptimePanel } from '@/features/dashboard/components/overview/uptime-panel'
import {
  useAnnouncements,
  useApiInfo,
  useDashboardContentVisibility,
  useFAQ,
} from '@/features/dashboard/hooks/use-status-data'
import { getUserLogs } from '@/features/usage-logs/api'
import type { UsageLog } from '@/features/usage-logs/data/schema'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber, formatQuota, formatTimestampToDate } from '@/lib/format'
import { requireServerSuccess } from '@/lib/server-error-message'

import { getModelStatus, type ModelStatus } from '../health/api'
import { ConnectPanel } from './connect-panel'
import { Meters } from './meters'

const STATUS_LABEL: Record<ModelStatus, string> = {
  normal: 'Running normally',
  degraded: 'Degraded',
  unavailable: 'Out of service',
}

const CONSUME = 2
const FAILED = 5
const LAMP_ROWS = 6
const REQUEST_ROWS = 8

function ModelLamps() {
  const { t } = useTranslation()
  const models = useQuery({
    queryKey: ['huiliu', 'model-status'],
    queryFn: getModelStatus,
    refetchInterval: 60_000,
  })
  const rows = (models.data ?? []).slice(0, LAMP_ROWS)

  return (
    <section className='relay-panel' aria-labelledby='relay-lamps-title'>
      <header>
        <h3 id='relay-lamps-title'>{t('Model Status')}</h3>
        <Link to='/model-status'>{t('All models')}</Link>
      </header>
      {rows.length === 0 ? (
        <p className='relay-panel-empty'>
          {models.isLoading ? t('Loading...') : t('No Data')}
        </p>
      ) : (
        <ul className='relay-lamps'>
          {rows.map((row) => (
            <li key={row.model} data-status={row.status}>
              <span className='relay-lamp' aria-hidden='true' />
              <code>{row.model}</code>
              <span>{t(STATUS_LABEL[row.status] ?? STATUS_LABEL.normal)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function RecentRequests() {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const logs = useQuery({
    queryKey: ['huiliu', 'overview', 'recent-requests'],
    queryFn: async () =>
      requireServerSuccess(await getUserLogs({ p: 1, page_size: 20 })),
    staleTime: 30 * 1000,
  })
  const rows = ((logs.data?.data?.items ?? []) as UsageLog[])
    .filter((row) => row.type === CONSUME || row.type === FAILED)
    .slice(0, REQUEST_ROWS)

  return (
    <section className='relay-panel' aria-labelledby='relay-requests-title'>
      <header>
        <h3 id='relay-requests-title'>{t('Recent requests')}</h3>
        <Link to='/usage-logs/$section' params={{ section: 'common' }}>
          {t('Usage Logs')}
        </Link>
      </header>
      {rows.length === 0 ? (
        <p className='relay-panel-empty'>
          {logs.isLoading ? t('Loading...') : t('No requests yet.')}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Time')}</TableHead>
              <TableHead>{t('Model')}</TableHead>
              <TableHead className='text-right'>{t('Tokens')}</TableHead>
              <TableHead className='text-right'>{t('Cost')}</TableHead>
              <TableHead className='text-right'>{t('Duration')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.id}
                data-failed={row.type === FAILED || undefined}
              >
                <TableCell>{formatTimestampToDate(row.created_at)}</TableCell>
                <TableCell>
                  <code>{row.model_name || '-'}</code>
                  {row.type === FAILED && (
                    <span className='relay-row-flag'>{t('Error')}</span>
                  )}
                </TableCell>
                <TableCell className='text-right'>
                  {formatNumber(row.prompt_tokens, locale)} /{' '}
                  {formatNumber(row.completion_tokens, locale)}
                </TableCell>
                <TableCell className='text-right'>
                  {formatQuota(row.quota)}
                </TableCell>
                <TableCell className='text-right'>{row.use_time}s</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  )
}

/** What the site operator has to say: shown only when there is something. */
function SiteNotes() {
  const visible = useDashboardContentVisibility()
  const announcements = useAnnouncements()
  const apiInfo = useApiInfo()
  const faq = useFAQ()
  const uptime = useQuery({
    queryKey: ['huiliu', 'overview', 'uptime'],
    queryFn: getUptimeStatus,
    enabled: visible.uptimeKuma,
    staleTime: 60 * 1000,
  })
  const uptimeGroups = uptime.data?.data
  const showUptime = Array.isArray(uptimeGroups) && uptimeGroups.length > 0
  const showAnnouncements =
    visible.announcements && announcements.items.length > 0
  const showApiInfo = visible.apiInfo && apiInfo.items.length > 0
  const showFaq = visible.faq && faq.items.length > 0
  if (!showAnnouncements && !showApiInfo && !showFaq && !showUptime) return null

  return (
    <div className='relay-overview-notes'>
      {showAnnouncements && <AnnouncementsPanel />}
      {showApiInfo && <ApiInfoPanel />}
      {showFaq && <FAQPanel />}
      {showUptime && <UptimePanel />}
    </div>
  )
}

/**
 * The account overview: balance and spend, what is needed to connect, the
 * state of the models and the latest requests. It replaces the upstream
 * overview (setup guide and summary cards); the operator's announcements, API
 * list, FAQ and uptime panels are the upstream ones and appear when they have
 * content.
 */
export function OverviewBoard() {
  const { t } = useTranslation()
  const models = useQuery({
    queryKey: ['huiliu', 'model-status'],
    queryFn: getModelStatus,
    refetchInterval: 60_000,
  })
  const working = (models.data ?? []).find((row) => row.status === 'normal')

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title>{t('Overview')}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className='relay-overview'>
          <Meters />
          <div className='relay-overview-split'>
            <ConnectPanel model={working?.model} />
            <ModelLamps />
          </div>
          <RecentRequests />
          <SiteNotes />
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
