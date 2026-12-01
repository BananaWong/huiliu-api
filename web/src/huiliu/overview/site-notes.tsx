/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { useQuery } from '@tanstack/react-query'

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

/** What the site operator has to say: shown only when there is something. */
export function SiteNotes() {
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
