# Changes in this fork

This repository is a modified version of [QuantumNous/new-api](https://github.com/QuantumNous/new-api)
(AGPL-3.0, with the additional terms in [NOTICE](./NOTICE)). It is based on tag `v1.0.0-rc.51`.
The original license, NOTICE, copyright headers and Go module paths are kept unchanged.

Frontend design and development by New API contributors. The upstream project is at
https://github.com/QuantumNous/new-api . The modifications listed below were made by
the operator of this fork, starting 2026-11-26. The About page of the running site
links to the exact source commit it was built from.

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
