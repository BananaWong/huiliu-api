/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useMemo, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { getUserQuotaDates } from '@/features/dashboard/api'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber, formatQuota } from '@/lib/format'
import { requireServerSuccess } from '@/lib/server-error-message'
import { computeTimeRange } from '@/lib/time'
import { useAuthStore } from '@/stores/auth-store'

import { hourlySpend } from './hourly-spend'

/**
 * An amount of money. Its length goes to the styles, which set a long amount
 * smaller so that the whole of it fits its meter.
 */
function Amount(props: { value: string }) {
  return (
    <p
      className='relay-meter-value'
      style={{ '--relay-chars': props.value.length } as CSSProperties}
    >
      {props.value}
    </p>
  )
}

function Bars(props: { hours: number[] }) {
  const peak = Math.max(...props.hours, 0)

  return (
    <div className='relay-meter-bars' aria-hidden='true'>
      {props.hours.map((value, index) => (
        <span
          // The slots are fixed positions on a time axis.
          // eslint-disable-next-line react/no-array-index-key
          key={index}
          data-empty={value <= 0 || undefined}
          style={{
            height: peak > 0 ? `${Math.max((value / peak) * 100, 4)}%` : '4%',
          }}
        />
      ))}
    </div>
  )
}

/**
 * The three numbers an account holder looks for first: what is left, what the
 * last day cost, and what has been spent in total.
 */
export function Meters() {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const user = useAuthStore((state) => state.auth.user)
  const range = useMemo(() => computeTimeRange(1), [])
  const remaining = Number(user?.quota ?? 0)
  const used = Number(user?.used_quota ?? 0)
  const requests = Number(user?.request_count ?? 0)

  const usage = useQuery({
    queryKey: [
      'dashboard',
      'overview',
      'summary-sparklines',
      range.start_timestamp,
      range.end_timestamp,
    ],
    queryFn: async () =>
      requireServerSuccess(
        await getUserQuotaDates({
          start_timestamp: range.start_timestamp,
          end_timestamp: range.end_timestamp,
          default_time: 'hour',
        })
      ),
    staleTime: 60 * 1000,
  })

  const items = usage.data?.data ?? []
  const daySpend = items.reduce(
    (sum, item) => sum + (Number(item.quota) || 0),
    0
  )
  const dayRequests = items.reduce(
    (sum, item) => sum + (Number(item.count) || 0),
    0
  )
  const hours = hourlySpend(items, range.end_timestamp)

  let runway = t('No recent usage')
  if (remaining <= 0) {
    runway = t('Balance depleted')
  } else if (daySpend > 0) {
    const days = remaining / daySpend
    if (days < 1) {
      runway = t('Less than 1 day left')
    } else {
      runway = t("About {{days}} days at the last day's rate", {
        days: days > 999 ? '999+' : formatNumber(Math.floor(days), locale),
      })
    }
  }

  return (
    <section className='relay-meters' aria-label={t('Balance')}>
      <div className='relay-balance relay-meter relay-meter-plate'>
        <h3>{t('Balance')}</h3>
        <Amount value={formatQuota(remaining)} />
        <p className='relay-meter-note' data-low={remaining <= 0 || undefined}>
          {runway}
        </p>
        <Button
          size='sm'
          nativeButton={false}
          role='link'
          render={<Link to='/wallet' />}
        >
          {t('Recharge')}
        </Button>
      </div>

      <div className='relay-meter'>
        <h3>{t('Last 24h usage')}</h3>
        <Amount value={formatQuota(daySpend)} />
        <p className='relay-meter-note'>
          {t('{{number}} requests', {
            number: formatNumber(dayRequests, locale),
          })}
        </p>
        <Bars hours={hours} />
      </div>

      <div className='relay-meter'>
        <h3>{t('Spent in total')}</h3>
        <Amount value={formatQuota(used)} />
        <p className='relay-meter-note'>
          {t('{{number}} requests', {
            number: formatNumber(requests, locale),
          })}
        </p>
      </div>
    </section>
  )
}
