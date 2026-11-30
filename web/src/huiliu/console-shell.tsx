/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { Link, useLocation } from '@tanstack/react-router'
import { Shield } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { LanguageSwitcher } from '@/components/language-switcher'
import { AuthenticatedLayout } from '@/components/layout'
import { resolveSidebarView } from '@/components/layout/lib/sidebar-view-registry'
import type { NavLink } from '@/components/layout/types'
import { NotificationPopover } from '@/components/notification-popover'
import { AnimatedOutlet } from '@/components/page-transition'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { SkipToMain } from '@/components/skip-to-main'
import { ThemeSwitch } from '@/components/theme-switch'
import { SidebarProvider } from '@/components/ui/sidebar'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { useNotifications } from '@/hooks/use-notifications'
import { useSidebarView } from '@/hooks/use-sidebar-view'
import { useSystemConfig } from '@/hooks/use-system-config'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

import { isActivePath, planConsoleLayout } from './console-plan'

function ConsoleShell(props: { tabs: NavLink[]; adminHome?: string }) {
  const { t } = useTranslation()
  const pathname = useLocation({ select: (l) => l.pathname })
  const { systemName, logo } = useSystemConfig()
  const notifications = useNotifications()

  return (
    <LayoutProvider>
      <SearchProvider>
        <SidebarProvider defaultOpen={false} className='flex-col'>
          <SkipToMain />
          <header className='z-40 shrink-0'>
            <div className='relay-console-rail border-b'>
              <div className='mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 md:px-6'>
                <Link
                  to='/'
                  className='flex min-w-0 items-center gap-2 transition-opacity hover:opacity-80'
                >
                  <img
                    src={logo}
                    alt=''
                    className='size-7 shrink-0 rounded-md object-cover'
                  />
                  <span className='truncate text-sm font-bold tracking-tight'>
                    {systemName}
                  </span>
                </Link>
                <div className='ml-auto flex shrink-0 items-center gap-1'>
                  {props.adminHome && (
                    <Link
                      to={props.adminHome}
                      aria-label={t('Admin console')}
                      className='text-muted-foreground hover:text-foreground hover:bg-accent inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium transition-colors'
                    >
                      <Shield aria-hidden='true' className='size-4' />
                      <span className='hidden sm:inline'>
                        {t('Admin console')}
                      </span>
                    </Link>
                  )}
                  <NotificationPopover
                    open={notifications.popoverOpen}
                    onOpenChange={notifications.setPopoverOpen}
                    unreadCount={notifications.unreadCount}
                    activeTab={notifications.activeTab}
                    onTabChange={notifications.setActiveTab}
                    notice={notifications.notice}
                    announcements={notifications.announcements}
                    loading={notifications.loading}
                  />
                  <LanguageSwitcher />
                  <ThemeSwitch />
                  <ProfileDropdown />
                </div>
              </div>
            </div>
            <nav aria-label={t('Console')} className='relay-console-tabs'>
              <div className='relay-console-nav mx-auto flex h-12 max-w-7xl items-center gap-1 overflow-x-auto px-4 md:px-6'>
                {props.tabs.map((item) => {
                  const url = String(item.url)
                  const active = isActivePath(pathname, url)
                  const Icon = item.icon
                  return (
                    <Link
                      key={url}
                      to={url}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium whitespace-nowrap transition-colors',
                        !active &&
                          'text-muted-foreground hover:text-foreground hover:bg-accent'
                      )}
                    >
                      {Icon && <Icon aria-hidden='true' className='size-4' />}
                      {t(item.title)}
                    </Link>
                  )
                })}
              </div>
            </nav>
          </header>
          <div
            id='content'
            className='@container/content mx-auto flex h-[calc(100svh-6.5rem-2px)] min-h-0 w-full max-w-7xl flex-col overflow-hidden'
          >
            <AnimatedOutlet />
          </div>
        </SidebarProvider>
      </SearchProvider>
    </LayoutProvider>
  )
}

/**
 * Console frame for signed-in pages. Account pages (overview, keys, logs,
 * wallet, profile, security) use the fork's top-tab shell; admin pages and
 * nested workspaces keep the upstream sidebar layout unchanged.
 */
export function ConsoleLayout() {
  const signedIn = useAuthStore((s) => !!s.auth.user)
  const pathname = useLocation({ select: (l) => l.pathname })
  const { navGroups } = useSidebarView()

  const plan = planConsoleLayout(
    pathname,
    navGroups,
    resolveSidebarView(pathname) !== null
  )

  if (!signedIn) return null
  if (plan.kind === 'upstream') return <AuthenticatedLayout />
  return <ConsoleShell tabs={plan.tabs} adminHome={plan.adminHome} />
}
