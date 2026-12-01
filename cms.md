# Brief: Git-based CMS with passkey sign-in (copy into a new project)

Paste everything below the line into Claude Code (or hand it to a developer) in the **new** website's repository. Fill in the `<…>` placeholders first.

---

## Goal

Add a content manager at `/admin` to this website. Editors change all text, links and images in a friendly web UI; every save is committed to this site's GitHub repository as JSON, and the host rebuilds the site. No database for content, no third-party CMS account, and no GitHub login for editors.

- Site name: `<SITE NAME>`
- Repo: `<owner>/<repo>`, branch `main`
- Framework: `<SvelteKit / Next.js / Astro / …>` (the reference build is SvelteKit; adapt the routes to this framework's server routes)
- Host: `<Vercel / Netlify / Cloudflare / VPS>`
- Brand colour for admin screens: `<#hex>`

Before writing code, read the codebase, list every piece of visible content that is currently hard-coded, and propose the collections and page files (see "Content model") for me to approve.

## Core rule: the CMS is the source of truth

Every visible piece of content (text, links, images, phone numbers, socials, menu items, buttons, form labels, e-mail wording) must come from `src/content/` and be editable in the CMS. Never hard-code content in components. A new piece of content means: add a field to the CMS config, read it in the content loader, use it in the component.

## Architecture

1. **CMS UI:** [Sveltia CMS](https://github.com/sveltia/sveltia-cms), pinned to an exact version loaded from unpkg (e.g. `@sveltia/cms@0.273.1`). Sveltia rejects unknown keys in its config, so check every option against the schema of that pinned version.
2. **Content:** one JSON file per item in `src/content/<collection>/`, plus single files in `src/content/pages/*.json` (one per page) and `src/content/settings/*.json` (site-wide: logo, contacts, socials, menu, forms, e-mails). Uploads go to `static/images/uploads` (served from `/images/uploads`).
3. **Content loader:** `src/lib/content.ts` imports the JSON at build time (`import.meta.glob(..., { eager: true })`) and exports typed, cleaned data (trimmed strings, defaults for empty fields, sorted lists, cleaned URLs). Components import only from here, never the JSON directly.
4. **Saving:** the CMS talks to GitHub **only through a server proxy** at `/admin/github/*`. The proxy checks the editor's session and adds a short-lived GitHub App token. No GitHub token ever reaches the browser.
5. **Sign-in:** passkeys (WebAuthn) via `@simplewebauthn/server` and `@simplewebauthn/browser`. No passwords.

## Security requirements (all mandatory)

### GitHub App + proxy

- Create a GitHub App with repository permission **Contents: Read and write** only, installed on **this repo only**. Env: `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY` (accept PEM with `\n` escapes or base64).
- Server mints an App JWT (RS256, `iat` backdated 60 s, `exp` ≤ 9 min), then an installation token scoped with `repositories: [<repo>]` and `permissions: { contents: 'write' }`. Cache it until 5 minutes before expiry.
- Proxy route `/admin/github/[...path]` (GET/POST/PUT/PATCH/DELETE):
  - Require a valid session on every request (401 otherwise).
  - REST `/api/v3/*`: allow only `/repos/<owner>/<repo>` and its sub-paths, plus `/rate_limit`; anything else is 403. GraphQL `/api/graphql` is forwarded. Paths not starting with `/api/` redirect to github.com (for "view on GitHub" links).
  - Answer `/api/v3/user` locally with a fixed fake editor user (an App token has no user).
  - On `GET /repos/<owner>/<repo>`, override `permissions` to `{ push: true, pull: true, admin: false, … }` so the CMS allows saving.
  - Forward only an allow-list of headers: request `accept, content-type, if-none-match, if-modified-since`; response `content-type, etag, last-modified, link, retry-after, x-ratelimit-*`. Rewrite `link` URLs to point back at the proxy. Always send `Cache-Control: no-store`.
- The CMS config is served from a route (`/admin/config.yml`) to signed-in editors only, and the server injects `api_root: <origin>/admin/github` under `backend.branch`. The YAML source lives in a server-only folder (e.g. `src/lib/server/cms/config.yml`), not in `static/`.
- The `/admin` page itself is served by a server route that redirects to `/admin/login` without a session, with `Cache-Control: no-store`, `X-Robots-Tag: noindex` and `<meta name="robots" content="noindex">`. Before Sveltia loads, a small script writes `localStorage['sveltia-cms.user'] = { backendName: 'github', token: 'server-proxy' }` so Sveltia skips its own login (the token is a placeholder; the proxy adds the real one). Hook `Storage.prototype.setItem` so that when Sveltia clears that key on sign-out, the browser goes to `/admin/logout`.

### Sessions

- Session cookie: `<memberId>.<expiresUnix>.<HMAC-SHA256 signature>`, 12-hour lifetime, flags `httpOnly; secure; sameSite=strict; path=/admin`.
- Signing key derived from server secrets (`ADMIN_SETUP_CODE` + `GITHUB_APP_PRIVATE_KEY`), so rotating either signs everyone out.
- Compare signatures with `timingSafeEqual` on fixed-length HMAC digests (hides length and content).
- Every check looks the member up in the team store, so removing someone signs them out immediately.
- Short-lived signed cookies (same scheme, 5 min, read-once: deleted when read) carry the WebAuthn challenge between the two steps of each ceremony.

### Passkeys and team

- Relying party ID = the request's hostname, expected origin = the request's origin (passkeys only work on this domain).
- Registration: `residentKey: 'required'`, `userVerification: 'required'`, `attestationType: 'none'`, `excludeCredentials` = the member's existing keys. Authentication: no `allowCredentials` (discoverable), `userVerification: 'required'`. Always verify with `requireUserVerification: true` and store the new signature counter.
- Store only public keys. Team store shape: `members: { id, name, role: 'owner' | 'editor', createdAt, passkeys: [{ id, publicKey, counter, transports, createdAt, lastUsedAt }] }[]`, `invites: { token, name, createdBy, expiresAt, usedAt? }[]`.
- **Storage must be durable on the chosen host.** A JSON file in a git-ignored `.data/` folder is fine for local dev and a VPS with a persistent disk; on serverless (Vercel/Netlify/Cloudflare) use a KV store or database instead. Serialise writes (queue + write-temp-then-rename for the file version).
- Flows:
  - `/admin/setup`: first owner only. Requires the one-time `ADMIN_SETUP_CODE` env var; disabled as soon as any member exists (checked again at the final step).
  - `/admin/team` (signed in): list members (name, role, device count, last used) and open invites. **Owner only:** create invite (random 24-byte token, 24-hour expiry, link `/admin/join/<token>`), cancel invite, remove member. The owner can never be removed.
  - `/admin/join/<token>`: invitee creates a passkey; the invite is marked used atomically, so a second use fails.
  - "Add this device" for a signed-in member (adds another passkey).
  - `/admin/login`: one "Sign in with passkey" button. `/admin/logout` clears the session.
- Endpoints: `passkey/register-options`, `passkey/register`, `passkey/login-options`, `passkey/login` (POST, JSON).
- Rate limiting: count failures (wrong setup code, unknown or invalid passkey) per IP; 10 failures per 15 minutes then 429. In-memory is best-effort; use the shared store on serverless if a hard limit matters.
- Error messages are plain-language and never reveal internals.

### Other

- Every `/admin/*` route: `prerender = false`, `noindex`.
- Any public form (contact, newsletter) gets a hidden honeypot field and server-side validation.
- `.env`, `.data/` git-ignored; `.env.example` documents every variable.

## CMS customisations (editor experience)

1. **Sidebar order:** everyday content first (news, releases, products…), then occasional pages, then setup (site settings, e-mails, menu). Each collection gets a Material Symbols `icon`, a `description`, a `summary` template and `sortable_fields` where useful.
2. **Plain-language labels and hints** on every field, written for a non-technical editor ("Shown on the news cards. One or two sentences.").
3. **Grouped fields:** long page/settings forms are split into collapsible sections (`widget: object`, `collapsed: true`). The content loader **flattens one level** of these groups, so the site reads each field by its own name whichever section it sits in. Field names must be unique within a file. (Keep an explicit exception list for objects that are meant to stay nested, e.g. `menu`.)
4. **Live preview of the real site:** register one preview template for every collection and page/settings file. It renders an `<iframe src="/admin/preview/<key>">` and `postMessage`s the unsaved draft (`{ type, slug, data, theme }`, target origin = own origin) on every change. Image paths in the draft are swapped for Sveltia's asset URLs so new uploads show before saving.
   - The preview route (session-protected, `ssr = false`, allow-listed keys) checks `event.origin`, calls `applyPreview(key, slug, draft)` in the content loader (which rebuilds that collection or file in place), and redraws the **real page components** with header and footer.
   - It tells the CMS it is ready (`smw-preview-ready`) so the first draft is sent; it disables link clicks and form submits; it follows the CMS's light/dark theme; and it scrolls to the field that just changed (diff the previous and new draft, then find the matching image `src` or text snippet on the page).
   - E-mail templates preview through the real e-mail renderer via a session-protected endpoint.
5. **Photo framing field:** a custom widget (`widget: framing`, loaded from `/admin/framing-field.js`, registered with `CMS.registerWidget`) next to each image field (`photo` → `photoFraming`). Editors tap/drag on the photo to set the focal point and zoom with a slider (100–300%). Saved as one string `"zoom x y"` (e.g. `"150 40 20"`); the uploaded file is never changed. The site applies it with `object-position` + `transform: scale()` inside a box with `overflow: hidden`.
6. **Branded loading screen:** logo, site name and spinner over the CMS until its UI has drawn (watch for its buttons with a MutationObserver), with a 15-second fallback. Respects dark mode and reduced motion.
7. **"Manage team" button** injected into the CMS top bar (next to the account menu) linking to `/admin/team`; re-inserted by a MutationObserver if the CMS redraws the bar; floats bottom-right as a fallback; icon-only on phones.
8. Admin pages (login, setup, join, team) match the site's brand, work on phones, and support dark mode.
9. Old `/admin/index.html` links redirect (308) to `/admin`.

## Environment variables

Server-only secrets. Never prefix them for client exposure (no `PUBLIC_`, `NEXT_PUBLIC_`, `VITE_`), and never commit them. Declare them in one place (e.g. `src/env.ts`). Make them all optional at startup: the site still runs without them, and `/admin` shows a plain message saying sign-in isn't switched on yet.

| Variable                 | Purpose                                                                                        |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| `ADMIN_SETUP_CODE`       | One-time code to create the first owner at `/admin/setup`; also part of the cookie signing key |
| `GITHUB_APP_ID`          | GitHub App ID                                                                                  |
| `GITHUB_APP_PRIVATE_KEY` | GitHub App private key (PEM with `\n` for line breaks, or base64)                              |
| `<KV/DB credentials>`    | Team/passkey store on serverless hosts (names depend on the store chosen)                      |

### `.env.example` to create

```sh
# Copy to .env and fill in. Never commit .env.

# --- Content manager (/admin) ---
# One-time code for creating the first admin at /admin/setup. Use a long random value:
#   openssl rand -base64 32
# Changing it signs everyone out.
ADMIN_SETUP_CODE=

# GitHub App that saves edits to the repo (GitHub → Settings → Developer settings → GitHub Apps).
# Repository permission "Contents: Read and write", installed on this repo only.
GITHUB_APP_ID=
# The app's private key (.pem file). Paste it as-is with \n for line breaks, or base64-encoded:
#   base64 -i your-app.private-key.pem | tr -d '\n'
GITHUB_APP_PRIVATE_KEY=

# Team/passkey store (serverless hosts only), e.g. KV_REST_API_URL / KV_REST_API_TOKEN
```

### Setup steps (put these in the README too)

1. **Create the GitHub App:** GitHub → Settings → Developer settings → GitHub Apps → New GitHub App.
   - Name: e.g. `<site>-content-manager`. Homepage URL: the site's URL.
   - Turn **off** Webhook (no webhook URL needed). No callback URL, no OAuth.
   - Repository permissions: **Contents → Read and write**. Leave everything else at "No access".
   - "Where can this app be installed": Only on this account.
2. **Note the App ID** shown on the app's page → `GITHUB_APP_ID`.
3. **Generate a private key** (same page, "Private keys" → Generate). A `.pem` file downloads → `GITHUB_APP_PRIVATE_KEY` (base64 it, or paste with `\n` line breaks). Store the `.pem` somewhere safe and delete the download.
4. **Install the app:** app page → Install App → choose the account → **Only select repositories** → `<repo>`.
5. **Create the setup code:** `openssl rand -base64 32` → `ADMIN_SETUP_CODE`.
6. **Serverless only:** create the KV store/database and add its credentials.
7. **Local:** `cp .env.example .env`, fill in, `npm run dev`. Passkeys work on `localhost` without HTTPS.
8. **Host:** add the same variables in the host's environment settings (Production, and Preview if wanted), then **redeploy** (env changes only apply after a redeploy).
9. **First sign-in:** open `https://<domain>/admin/setup`, enter your name and the setup code, and create a passkey. You are now the owner. Invite editors from `/admin/team`.
10. Passkeys are tied to the domain they were created on. Set up on the final domain; moving to a new domain means creating passkeys again (run setup once more on an empty team store).

### Rotating secrets

- Leaked setup code or suspected session theft: change `ADMIN_SETUP_CODE` and redeploy (signs everyone out; passkeys keep working).
- Leaked GitHub key: GitHub App page → revoke that private key, generate a new one, update `GITHUB_APP_PRIVATE_KEY`, redeploy.

## Deliverables

1. Content moved into `src/content/` JSON, the CMS config, and the typed content loader with `applyPreview`.
2. The admin routes, proxy, passkey and team flows above.
3. README section: setup steps (create the GitHub App, set env vars, open `/admin/setup`), how to add a new collection or page file (config → loader → preview key list → preview page map → preview script names), and the "CMS is the source of truth" rule.
4. `.env.example` updated.

## Acceptance checks

- `/admin`, `/admin/config.yml`, `/admin/github/*` and `/admin/preview/*` return 401 or redirect when signed out.
- The proxy refuses any repo other than this one (403).
- No GitHub token appears in browser storage, network responses or page source.
- Setup works once with the right code and is disabled afterwards; a wrong code 10 times gives 429.
- An invite link works once and expires after 24 hours; a removed member is signed out on their next request.
- Editing any field shows in the live preview as you type; saving creates a commit on `main` and the host rebuilds.
- Type-check and production build pass.
