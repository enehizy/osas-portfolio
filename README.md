# osas-portfolio

Personal portfolio built with [SvelteKit](https://svelte.dev/docs/kit) (Svelte 5), Tailwind CSS v4 and Lucide icons, with a content manager at `/admin`.

```sh
npm install
npm run dev      # start dev server
npm run build    # production build
npm run preview  # preview the build
npm run check    # type-check
npm run lint     # prettier + eslint
```

## The content manager is the source of truth

Every piece of visible content (text, links, images, social links, button labels) lives as JSON in `src/content/` and is editable at **`/admin`**. Never hard-code content in components.

| Where                              | What                                                          |
| ---------------------------------- | ------------------------------------------------------------- |
| `src/content/projects/*.json`      | Projects (web and mobile slideshows)                          |
| `src/content/services/*.json`      | Services list                                                 |
| `src/content/skills/*.json`        | Skills marquee                                                |
| `src/content/pages/home.json`      | Home page headings and text                                   |
| `src/content/pages/not-found.json` | 404 page                                                      |
| `src/content/settings/site.json`   | Name, tab title, e-mail, social links, footer                 |
| `static/images/uploads/`           | Uploaded images and videos (served from `/images/uploads`)    |
| `src/lib/content.svelte.ts`        | Content loader: components import content only from here      |
| `src/lib/server/cms/config.yml`    | CMS configuration (fields, labels, hints)                     |
| `.cms/team.json`                   | Team members and passkey **public** keys (managed by the app) |

Each save in the CMS is a commit to `main`; the host then rebuilds the site.

### Adding content

- **A new field:** add it to `src/lib/server/cms/config.yml` → read it in the matching builder in `src/lib/content.svelte.ts` → use it in a component.
- **A new collection or page file:** add it to `config.yml` (`folder:` or `files:`) → load and build it in `content.svelte.ts` → add its name to `PREVIEW_KEYS` (same file) → render it in `src/routes/admin/preview/[key]/+page.svelte` → add its name to `PREVIEW_NAMES` in `static/admin/cms.js`.
- Fields inside a collapsible group (`widget: object`) are flattened by the loader, so field names must be unique within a file. Objects that are real nested data go in `KEEP_NESTED`.
- A photo field `photo` gets framing with a sibling `photoFraming` field (`widget: framing`); render it with `FramedImage`.
- Sveltia CMS rejects unknown config keys. Check new options against the schema of the pinned version (`ADMIN_CMS_VERSION` in `src/lib/server/cms/page.ts`).

### Uploaded images and videos

`npm run optimize-media` shrinks new uploads in `static/images/uploads`: JPG/PNG become WebP (1440px wide at most), and videos are re-encoded to compact MP4s that start playing straight away (needs `ffmpeg`, e.g. `brew install ffmpeg`). The original is replaced and the content JSON is updated to the new file name; add `-- --dry` to see what it would do first. Run it after pulling CMS uploads, then commit the result.

It also runs before every build on Vercel, so uploads published from the CMS are optimized in production even if nobody ran it locally. Vercel has no `ffmpeg`, so there only images are converted. Videos are skipped until someone runs the command locally.

## How sign-in and saving work

- **Sign-in:** passkeys only (Face ID, fingerprint, device PIN). No passwords and no GitHub accounts for editors. Passkeys only work on the domain they were created on.
- **Saving:** the CMS talks to GitHub only through the server proxy at `/admin/github/*`, which checks the editor's session and adds a short-lived GitHub App token limited to this repo. No GitHub token ever reaches the browser.
- **No database:** the private half of each passkey stays on the editor's device. The server only needs the public half, which the GitHub App commits to `.cms/team.json` together with the team list. Invite links are stored only as hashes. Team changes are committed with `[skip ci]`, and `vercel.json` skips Vercel builds when only `.cms/` changed.

## Setting up the content manager

1. **Create the GitHub App:** GitHub → Settings → Developer settings → GitHub Apps → New GitHub App.
   - Name: e.g. `osas-portfolio-content-manager`. Homepage URL: the site's URL.
   - Turn **off** Webhook. No callback URL, no OAuth.
   - Repository permissions: **Contents → Read and write**. Leave everything else at "No access".
   - "Where can this app be installed": Only on this account.
2. **Note the App ID** on the app's page → `GITHUB_APP_ID`.
3. **Generate a private key** (same page → Private keys → Generate). A `.pem` file downloads → `GITHUB_APP_PRIVATE_KEY`: run `base64 -i your-app.private-key.pem | tr -d '\n'` and use the output. Keep the `.pem` somewhere safe and delete the download.
4. **Install the app:** app page → Install App → your account → **Only select repositories** → `osas-portfolio`.
5. **Create the setup code:** `openssl rand -base64 32` → `ADMIN_SETUP_CODE`.
6. **Local:** `cp .env.example .env`, fill it in, `npm run dev`. Passkeys work on `localhost` without HTTPS. Note that local sign-ins write to the real `.cms/team.json` on GitHub.
7. **Host:** add the same three variables in the host's environment settings, then **redeploy** (env changes only apply after a redeploy). The admin area needs a server, so the site can't be deployed as purely static files.
8. **First sign-in:** open `https://<your-domain>/admin/setup`, enter your name and the setup code, and create a passkey. You're now the owner. Invite editors from **Manage team** (`/admin/team`).
9. Set up on the final domain. Moving to a new domain means creating passkeys again: delete `.cms/team.json` and run setup once more.

### Rotating secrets

- Leaked setup code or suspected session theft: change `ADMIN_SETUP_CODE` and redeploy. Everyone is signed out; passkeys keep working.
- Leaked GitHub key: GitHub App page → revoke that private key, generate a new one, update `GITHUB_APP_PRIVATE_KEY`, redeploy.
