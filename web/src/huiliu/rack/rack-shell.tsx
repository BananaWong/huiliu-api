/*
This file is part of a modified version of new-api (https://github.com/QuantumNous/new-api),
licensed under the GNU Affero General Public License v3.0. See HUILIU_CHANGES.md.
*/
import { Link } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { CommandMenu } from '@/components/command-menu'
import { ConfigDrawer } from '@/components/config-drawer'
import { LanguageSwitcher } from '@/components/language-switcher'
import { NavGroup } from '@/components/layout/components/nav-group'
import { SidebarViewHeader } from '@/components/layout/components/sidebar-view-header'
import { NotificationPopover } from '@/components/notification-popover'
import { AnimatedOutlet } from '@/components/page-transition'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { SkipToMain } from '@/components/skip-to-main'
import { ThemeSwitch } from '@/components/theme-switch'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { useNotifications } from '@/hooks/use-notifications'
import { useSidebarView } from '@/hooks/use-sidebar-view'
import { useSystemConfig } from '@/hooks/use-system-config'
import { useTopNavLinks } from '@/hooks/use-top-nav-links'
import { useAuthStore } from '@/stores/auth-store'

import { QuietBoundary } from '../quiet-boundary'
import { RackCable } from './rack-cable'
import { arrangeRail } from './rail-plan'

function Brand() {
  const { systemName, logo } = useSystemConfig()

  return (
    <Link to='/' className='relay-rail-brand'>
      <img src={logo} alt='' />
      <span>{systemName}</span>
    </Link>
  )
}

/** Links back to the public pages, as the site settings list them. */
function SiteLinks() {
  const { t } = useTranslation()
  const links = useTopNavLinks().filter((link) => link.href !== '/dashboard')
  if (links.length === 0) return null

  return (
    <nav aria-label={t('Site pages')} className='relay-rail-site'>
      {links.map((link) =>
        link.external ? (
          <a
            key={link.href}
            href={link.href}
            target='_blank'
            rel='noopener noreferrer'
          >
            {link.title}
          </a>
        ) : (
          <Link key={link.href} to={link.href}>
            {link.title}
          </Link>
        )
      )}
    </nav>
  )
}

/**
 * The rail is the only way around, so it does not fold away on a wide screen:
 * the keyboard shortcut and the layout choices of the theme drawer ask to
 * close it and are not followed. On phones it is a sheet with its own state.
 */
function keepRailOpen() {}

function Rack() {
  const { t } = useTranslation()
  const sidebar = useSidebarView()
  const notifications = useNotifications()
  const accountTitle = t('Console')
  const adminTitle = t('Admin console')
  const banks = useMemo(
    () =>
      sidebar.view
        ? sidebar.navGroups
        : arrangeRail(sidebar.navGroups, {
            account: accountTitle,
            admin: adminTitle,
          }),
    [sidebar.view, sidebar.navGroups, accountTitle, adminTitle]
  )

  return (
    <SidebarProvider open onOpenChange={keepRailOpen} className='relay-rack'>
      <SkipToMain />
      <Sidebar collapsible='offcanvas' variant='sidebar' className='relay-rail'>
        <SidebarHeader className='relay-rail-head'>
          <Brand />
          <Search className='relay-rail-search' />
        </SidebarHeader>
        {sidebar.view && <SidebarViewHeader view={sidebar.view} />}
        <SidebarContent className='relay-rail-nav'>
          {banks.map((bank) => (
            <NavGroup
              key={bank.id || bank.title}
              id={bank.id}
              title={bank.title}
              items={bank.items}
            />
          ))}
        </SidebarContent>
        <SidebarFooter className='relay-rail-foot'>
          <SiteLinks />
          <div className='relay-rail-tools'>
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
            <ConfigDrawer />
            <ProfileDropdown />
          </div>
        </SidebarFooter>
      </Sidebar>

      <div className='relay-rack-main'>
        <div className='relay-rack-strip'>
          <SidebarTrigger variant='ghost' className='size-9' />
          <Brand />
        </div>
        <div className='relay-rack-frame'>
          <span className='relay-rack-socket' aria-hidden='true' />
          <div id='content' className='relay-rack-surface @container/content'>
            <AnimatedOutlet />
          </div>
        </div>
      </div>

      <QuietBoundary>
        <RackCable />
      </QuietBoundary>
    </SidebarProvider>
  )
}

/**
 * Frame of every signed-in page, account and admin alike: a rail of jacks on
 * the blue field and the page set into it as the work surface. There is no top
 * bar; search, notices, language, theme and the account menu sit on the rail.
 * The entries, their filtering by role and settings, the active check, the
 * folding groups and the chat list are the upstream navigation components.
 */
export function RackLayout() {
  const signedIn = useAuthStore((s) => !!s.auth.user)
  // Unmount pages on sign-out, otherwise their queries refetch and report an expired session.
  if (!signedIn) return null

  return (
    <LayoutProvider>
      <SearchProvider>
        <Rack />
        <CommandMenu />
      </SearchProvider>
    </LayoutProvider>
  )
}
