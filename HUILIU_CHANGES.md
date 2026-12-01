# Changes in this fork

This repository is a modified version of [QuantumNous/new-api](https://github.com/QuantumNous/new-api)
(AGPL-3.0, with the additional terms in [NOTICE](./NOTICE)). It is based on tag `v1.0.0-rc.51`.
The original license, NOTICE, copyright headers and Go module paths are kept unchanged.

Frontend design and development by New API contributors. The upstream project is at
https://github.com/QuantumNous/new-api . The modifications listed below were made by
the operator of this fork, starting 2026-11-26. The Copyright & licenses page of the
running site (`/copyright`) links to the exact source commit it was built from.

## 2026-11-26

Build
- `.github/workflows/huiliu-image.yml`: builds `linux/amd64` and publishes `ghcr.io/bananawong/huiliu-api`.
  The image version is `huiliu-<date>-<commit>`.

Server
- `router/web-router.go`: the page title and description come from the SystemName option
  (`__SITE_NAME__` placeholder in `web/index.html`); `/favicon.ico` and `/logo.png` serve the
  Logo option (data URI or URL) and fall back to the bundled files.
- `middleware/cors.go`: the version response header is no longer sent.
- `common/constants.go`, `service/http.go`: the request id header is `X-Request-Id`; the old
  header name from upstream relays is still captured and not passed through.
- `relaykit/types/error.go`, `controller/*`, `middleware/utils.go`, `service/error.go`: the error
  type in relay error bodies is `api_error` (tests updated).
- `main.go`: the analytics placeholders no longer leave marker comments in the page.
- `common/constants.go`: the built-in SystemName default is the neutral `API` (only used until
  the SystemName option is set).

Frontend
- `web/src/huiliu/`: fork-specific code (auth page frame, license notice, source links).
- `web/src/features/about/index.tsx`: the About page always ends with the license notice
  (attribution, upstream link, source of this build, license); the empty state no longer
  shows the upstream repository.
- `web/src/features/auth/auth-layout.tsx`: auth pages use the two-column frame from `web/src/huiliu/`.
- `web/src/routes/_authenticated/route.tsx`: signed-in pages use `ConsoleLayout` from
  `web/src/huiliu/console-shell.tsx`. Account pages (overview, dashboard, keys, usage logs,
  wallet, profile, security) get a top-tab shell without the sidebar; admin pages and nested
  workspaces keep the upstream sidebar layout. Administrators get an "Admin console" tab.
- `web/src/components/layout/components/public-header.tsx`: the public header is a full-width bar
  with a bottom rule (no floating pill on scroll); the active link has a primary-colour underline.
- `web/src/features/pricing/index.tsx`: plain primary-colour wash instead of the multi-colour
  radial background; left-aligned page header with the search box beside it on wide screens.
- `web/src/styles/theme-presets.css`, `web/src/lib/theme-customization.ts`: new `huiliu` (Teal Ink)
  palette, used by default. `web/src/context/theme-customization-provider.tsx`: only the upstream
  `default` palette clears the preset attribute.
- `web/src/lib/theme-storage.ts`, `web/index.html`: theme preference keys use the `site:theme:v1:` prefix.
- `web/src/lib/constants.ts`, `system-brand.tsx`, `footer.tsx`: neutral fallback name before the
  SystemName option loads.
- `web/public/favicon.ico`, `web/public/logo.png`: neutral fallback icons.
- Locale files: strings for the above in all seven languages (`web/scripts/huiliu-add-i18n.mjs`
  appends keys without re-serializing the files). The "Model Square" label reads
  "Models & Pricing" / 模型与价格 / 模型與價格.

## 2026-11-27

Server
- `service/huiliu_health.go`, `setting/operation_setting/huiliu_health_setting.go`: passive channel health job
  on the master node, every five minutes. It counts real request outcomes from the consume and error logs
  per request id (retries on the same channel count once); caller errors (400, 413, 415, 422, 499) do not
  count. A channel with automatic disabling (`auto_ban`) on is disabled after 3 consecutive failures or a
  failure rate of 50% over at least 10 requests in the last 30 minutes, and put back after 30 minutes,
  doubling on each repeat within 6 hours (at most 8 hours). The state lives in the channel's status reason
  (`huiliu-health#<strikes>: …`); the job only re-enables channels it disabled itself. All thresholds and
  the on/off switch are options under `huiliu_health_setting.*`. No probes are sent and nothing is spent.
- `controller/huiliu_health.go`, `router/api-router.go`, `middleware/access_token_routes.go`:
  `GET /api/huiliu/channel-health` (admins: per channel and model, last hour and day) and
  `GET /api/huiliu/model-status` (signed-in users: per model of their group, no channel names or error text).
- `common/init.go`: `ERROR_LOG_ENABLED` defaults to true (the health job reads error logs).
- `main.go`: starts the health job.
- `common/huiliu_upstream_wording.go`, `service/huiliu_upstream_wording.go`, `controller/relay.go`,
  `controller/playground.go`, `model/log.go`, `setting/operation_setting/huiliu_privacy_setting.go`, `i18n/`:
  callers no longer read an upstream's own wording. For a request that reached a channel, an error that
  carries what the upstream returned (any type other than `api_error`) becomes `relay.upstream_unavailable`
  when the upstream could not serve it (401, 402, 403, 408, 429, 5xx); the gateway's own errors (`api_error`,
  such as a rejected request or insufficient quota) keep their wording whatever the status. Every other error
  keeps its text with every URL, domain name and IPv4 address masked (the stock masking covers only the
  channel's own address). The type decides, not the code: a relay upstream answers with codes such as
  `insufficient_user_quota`. The same applies to the error logs users read and export; administrators still
  see the original text. Covered: the main relay and playground error responses; Gemini-native, Responses
  WebSocket and task errors are not. Option `huiliu_privacy_setting.hide_upstream_wording`, on by default.

Frontend
- `web/src/huiliu/health/`: Channel Health page (admin sidebar, `/channel-health`) and Model Status page
  (account tabs, `/model-status`); `web/src/hooks/use-sidebar-data.ts` links them; strings in all seven
  languages; status labels registered in `web/src/i18n/static-keys.ts`.

## 2026-11-30

Frontend
- `web/src/huiliu/relay-home.tsx` and `web/src/huiliu/relay-routing-demo.tsx`: the built-in homepage puts
  the API address beside the sign-in and example shortcuts. A simulated request travels from application
  to gateway to model on demand. Keyboard and reduced-motion users see the completed state immediately.
  The demo stays in the browser. The quickstart provides cURL, Python and Node.js examples for `/v1/models`.
- `web/src/features/keys/components/api-keys-table.tsx`: accounts without keys see a first-key action and
  a link to the homepage code examples.
- `web/src/styles/relay.css` and `web/src/styles/theme-presets.css`: 巴拿拿中转站 branding and a banana
  palette for public and authenticated pages. A separate account-navigation row scrolls on small screens.
- `web/public/logo.png`, `web/public/favicon.ico`, and `web/public/banana-switch.webp`: banana mark and
  generated industrial-design artwork for the homepage and the authentication layout.
- Installations with earlier branding in site settings can set `SystemName` to `巴拿拿中转站`
  and clear the old `Logo`, `HomePageContent`, `About`, and `Footer` values to use the bundled brand.
  Existing custom content continues to take precedence.

## 2026-12-01

Frontend
- `web/src/huiliu/cable/`: a cable drawn in SVG and moved by a small rope simulation (`rope.ts`,
  `cable-engine.ts`, `cable-layer.tsx`). It can be dragged by its plugs, brushed with the pointer, and
  sways when the page scrolls. The loop stops when the cable hangs still, is scrolled away or the page
  is hidden; with reduced motion it is drawn at rest and never animates.
- `web/src/huiliu/patch-bay.tsx`, `web/src/huiliu/patch-samples.ts`, `web/src/huiliu/relay-home.tsx`: the
  homepage is a patch bay. One cable runs from a client (cURL, Python, Node.js) to an endpoint (chat,
  images, models, Gemini native); where it is plugged decides the request shown and the sample reply
  that plays. Both ends are also radio groups, so the keyboard and screen readers reach every
  combination without dragging; a keyboard choice shows the finished state at once. The reply is
  written in the page and labelled as a sample; nothing is sent. The plugs are put back on their
  sockets whenever the sockets move (resize, late font, language change). It replaces
  `relay-routing-demo.tsx` and the three-tab quickstart.
- `web/src/huiliu/cable/hanging-cable.tsx`, `web/src/huiliu/auth-shell.tsx`: the sign-in panel shows the
  same cable in place of the generated artwork (`web/public/banana-switch.webp` is removed).
- `web/src/huiliu/console-shell.tsx`: the account console has a blue top bar and a separate tab row.
- `web/src/styles/relay.css`, `web/src/styles/theme-presets.css`: the `huiliu` palette is a blue field
  with a yellow cable (blue for the interface, yellow kept for the cable and the main action on the
  field), in light and dark. Parts placed on the field remap the theme tokens locally so upstream
  controls stay legible there.
- `web/src/styles/index.css`, `web/package.json`, `THIRD-PARTY-LICENSES.md`: Martian Mono (OFL-1.1,
  variable, width axis) for API paths and code.
- `web/src/features/about/index.tsx`: the About header carries a `relay-about-header` class so it does
  not draw a second rule above the license notice. The notice itself is unchanged.
- `web/public/logo.png`, `web/public/favicon.ico`: the mark is the cable hanging between two sockets.
- Locale files: strings for the above in all seven languages.
- `web/src/styles/relay.css`: the endpoint sockets of the patch bay have a fixed width, so a late
  monospace font does not move them; below 1200px the hint sits under the board instead of between
  the two columns.

## 2026-12-01, second change: the rest of the site

Copyright and licensing
- `web/src/huiliu/copyright-page.tsx`, `web/src/routes/copyright/index.tsx`: a Copyright & licenses
  page at `/copyright`, open to everyone and rendered by code. It carries the attribution sentence
  required by NOTICE word for word, the link to the upstream project and its copyright line, the
  attribution line the footer used to show, the license with its no-warranty statement, the source of
  the running build pinned to its commit, this file, NOTICE, the third-party licenses and the fonts.
- `web/src/huiliu/copyright-link.tsx`: the link to that page. It is rendered by
  `web/src/components/layout/components/footer.tsx` (also when site settings supply a custom footer),
  by the sign-in frame (`web/src/huiliu/auth-shell.tsx`) and by the account menu
  (`web/src/components/profile-dropdown.tsx`).
- `web/src/components/layout/components/footer.tsx`: `ProjectAttribution` is exported and shown on the
  Copyright & licenses page; the footer shows the link instead.
  `web/src/components/layout/components/public-layout.tsx`: every public page ends with the footer
  (it used to be on the homepage only). `web/src/features/about/index.tsx`: the license notice moved to
  the new page (`web/src/huiliu/license-notice.tsx` is removed).
- LICENSE, NOTICE, the copyright headers and the locale keys of the attribution are unchanged.

Version and update check
- `web/src/components/layout/components/app-header.tsx`, `public-header.tsx`: the version label and the
  "System updates" dialog are no longer shown in the headers.
  `web/src/features/system-settings/maintenance/update-checker-section.tsx`: System maintenance shows
  the running version and the start time without the update check. The check compared this fork's
  version names against upstream release tags. `web/src/features/system-update/` is left in place,
  unmounted.

Design of every page other than the homepage
- `web/src/styles/relay-system.css` (new): white plates with ink hairlines and no shadows; controls
  (buttons, inputs, selects, tabs) have round ends, set by giving them their own `--radius`, so joined
  groups keep their flat inner edges; floating parts (dialogs, sheets, menus) have an ink edge and a
  blue shadow over a blue-tinted backdrop; table headers end on an ink rule and the row under the
  pointer carries a yellow mark; empty states draw their icon in a socket. The rules address upstream
  components through `data-slot`, are unlayered so they win over utility classes, and apply only to the
  `huiliu` preset.
- `web/src/styles/theme-presets.css`: the `huiliu` preset declares every surface token itself and opts
  out of the semantic surface bridge. The sidebar tokens are the blue field, so the admin sidebar and
  bar form a blue chassis around the work surface. Pale surfaces take their hue from `--relay-cool`:
  written as hex, or converted to `lab()` by the build, a colour this close to grey loses its hue in
  `color-mix(in oklch, …)` and two of them mix to pink (seen on hovered table rows). Table tokens are
  declared in the preset, so they follow it in dark mode. Latin text uses Public Sans and code uses
  Martian Mono.
- `web/src/components/layout/components/section-page-layout.tsx`: class hooks on the page head and
  title (heavy title on an ink rule; the title keeps its width and the actions wrap).
- `web/src/features/dashboard/components/overview/summary-cards.tsx`: class hook on the balance
  panel, which is set on the blue field.
- `web/src/huiliu/fault-page.tsx`, `web/src/features/errors/*.tsx`: the 401, 403, 404, 500 and 503
  pages state the problem in a heading, say what to do next and show the cable out of its socket. The
  drawing on the 401, 403, 500 and 503 pages is static and loads nothing. The link to the upstream
  issue tracker on the 500 page and the button without an action on the 503 page are removed.
- `web/src/huiliu/cable/loose-cable.tsx`, `rope.ts`, `cable-engine.ts`, `cable-layer.tsx`: on the 404
  page the cable is plugged into the address that led nowhere and hangs loose at the other end (the
  rope simulation gained a free end). Dropping the plug on the Home socket goes home; the socket is
  also a link and the page has ordinary buttons, so nothing depends on dragging. The cable is now drawn
  up to the plug's boot, so the pin shows on its own.
- `web/src/huiliu/signal-loader.tsx`, `web/src/components/loading-state.tsx`,
  `web/src/components/navigation-progress.tsx`: waiting is a signal travelling along a line; the
  navigation progress bar is yellow in the `huiliu` preset.
- `web/src/huiliu/auth-shell.tsx`: larger title and taller fields on the sign-in and sign-up forms.
- `web/src/components/layout/components/public-header.tsx`: class hook on the sign-in link of the
  phone menu, drawn as the primary action.
- Locale files: strings for the above in all seven languages.

## 2026-12-01, third change: the frame of signed-in pages, the overview, the price board

The pages still read as upstream with a new skin, because their skeleton was unchanged (a top bar,
a sidebar of icons, an overview made of small cards). This change replaces the skeleton.

Frame of signed-in pages
- `web/src/huiliu/rack/rack-shell.tsx`, `web/src/routes/_authenticated/route.tsx`: every signed-in
  page, account and admin alike, uses one frame: a rail of jacks on the blue field with the page set
  into it. There is no top bar. Search, the links back to the public pages, notices, language, theme,
  the theme drawer and the account menu sit on the rail; on phones the rail is a sheet opened from a
  strip. The entries, their filtering by role and by the sidebar settings, the active check, the
  folding groups, the chat list and the System Settings view with its back link are the upstream
  navigation components (`NavGroup`, `SidebarViewHeader`, `useSidebarView`); the frame only arranges
  and draws them. `web/src/huiliu/rack/rail-plan.ts` puts the account entries in one bank in a fixed
  order and the admin entries in a second one. It replaces `console-shell.tsx` and `console-plan.ts`
  (removed) and the use of the upstream `AuthenticatedLayout`, which is left in place.
- `web/src/huiliu/rack/rack-cable.tsx`: a cable runs from the jack of the page on show to a socket
  beside the page. Changing page sends the plug to its new jack and brings that entry into view; the
  plug can also be carried to another jack, which follows that entry's link. It is decoration over
  ordinary links: it sits behind an error boundary (`web/src/huiliu/quiet-boundary.tsx`) and is not
  drawn when no entry belongs to the page or when there is no rail (phones, other presets).
  `web/src/huiliu/cable/cable-layer.tsx`: the plug's grip radius is a prop and its shapes sit in one
  group, so a caller can draw them smaller.
  The rail does not fold away on a wide screen (the keyboard shortcut and the layout choices of the
  theme drawer are not followed, and those two choices are hidden in the `huiliu` preset); the
  drawer's content width choice applies to the work surface. Only entries that lead to a page are
  jacks: the entries of the chat list that launch an outside client are not.
  When the group of the page on show is folded, the plug moves to the group's own row; a press on
  the plug there opens the group again.
- `web/src/routes/_authenticated/errors/$error.tsx`: no toolbar of its own any more; the frame
  carries those controls.
- `web/src/styles/relay-system.css`: rules of the rail (an entry is a label with a socket and no
  icon), the work surface and the phone strip. The rules for the upstream admin bar are removed.

Overview
- `web/src/huiliu/overview/` (`overview-board.tsx`, `meters.tsx`, `connect-panel.tsx`,
  `site-notes.tsx`),
  `web/src/features/dashboard/index.tsx`: the Overview section renders the fork's own page: balance,
  spend of the last 24 hours by hour and in total; the address, a key and a sample request (or, for
  an account without a key, the steps to take first); the state of the models; the latest requests.
  The operator's announcements, API list, FAQ and uptime panels are the upstream components and
  appear when they have content, each as tall as what it holds. An amount too long for its meter at
  the usual size is set smaller, so that the whole of it is shown. The upstream overview
  (`overview-dashboard.tsx`) is left in place, unmounted.

Models & prices
- `web/src/features/pricing/hooks/use-filters.ts`: the price table is the default view; cards are
  the alternative (`?view=card`). `web/src/features/pricing/index.tsx`: the filter column beside the
  list is gone; the same filters open from the toolbar at every width.

Tables and icons
- `web/src/components/data-table/core/data-table-view.tsx`: class hook on the table frame;
  `web/src/components/ui/icon-badge.tsx`: a `data-slot`. In the `huiliu` preset tables stand open (no
  box around them), and the tinted squares behind icons are removed where the tile holds a single icon (the tone stays on the icon).
- Locale files: strings for the above in all seven languages.

