# Configuration

Every setting has a safe default for local development. In production, set them as **environment variables**, or put
them in `backend/config/application.yml`. Spring Boot reads that file automatically and **git ignores it**, so secrets
stay on the server. A template is in [`backend/config/application.example.yml`](../backend/config/application.example.yml).

- [Server settings](#server-settings)
- [Database](#database)
- [Email and alerts](#email-and-alerts)
- [Address suggestions](#address-suggestions)
- [First admin account and recovery](#first-admin-account-and-recovery)
- [Plans and prices](#plans-and-prices)
- [Business details on the website](#business-details-on-the-website)
- [Website build settings](#website-build-settings)

---

## Server settings

| Environment variable | `application.yml` key | Default | Purpose |
|---|---|---|---|
| `PORT` | `server.port` | `8080` | HTTP port |
| `SITE_URL` | `app.site-url` | `http://localhost:5173` | Public address. Used in the sitemap, robots.txt and links in alert emails. |
| `COOKIE_SECURE` | `server.servlet.session.cookie.secure` | `false` | **Set to `true` in production** (the site must be served over HTTPS). |

Sessions last 8 hours. Session cookies are HttpOnly and `SameSite=Strict`. Behind a reverse proxy, the
`X-Forwarded-*` headers are honoured (`server.forward-headers-strategy: native`), so the real visitor address is used
for rate limiting.

## Database

| Environment variable | Default | Purpose |
|---|---|---|
| `DB_URL` | `jdbc:h2:file:./data/astute;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE` | JDBC address |
| `DB_USERNAME` | `sa` | Database user |
| `DB_PASSWORD` | *(empty)* | Database password |

- **Default: H2 file database.** Everything lives in one file, `backend/data/astute.mv.db`. Nothing else needs to be
  installed. Back it up by copying the file while the backend is stopped.
- **PostgreSQL or Supabase.** Turn on the `supabase` profile (`SPRING_PROFILES_ACTIVE=supabase`) and point `DB_URL`
  at your database. The profile keeps a small connection pool (`DB_POOL_SIZE`, default 5) and stores all tables in
  their own schema (`DB_SCHEMA`, default `astute`). With Supabase, use the **Session pooler** (port 5432), and **do not
  use the `public` schema**: Supabase publishes it through its REST API, which would expose applicants' personal
  information.
- Tables are created and updated automatically on start-up (`ddl-auto: update`).

## Email and alerts

Without email settings, staff reply from their own email program and no alerts are sent. To let the server send
email:

| Environment variable | Example |
|---|---|
| `MAIL_FROM` | `Astute Funerals <astutefunerals@morokagroup.co.za>` |
| `SPRING_MAIL_HOST` / `SPRING_MAIL_PORT` | `mail.morokagroup.co.za` / `587` |
| `SPRING_MAIL_USERNAME` / `SPRING_MAIL_PASSWORD` | the mailbox login |
| `SPRING_MAIL_PROPERTIES_MAIL_SMTP_AUTH` / `SPRING_MAIL_PROPERTIES_MAIL_SMTP_STARTTLS_ENABLE` | `true` / `true` |
| `MAIL_ALERTS_TO` | Where new-enquiry alerts go. Empty means the `MAIL_FROM` address. |
| `MAIL_ALERTS` | `false` switches alerts off. Default `true`. |

Once set, a **Send email** button appears in Messages, and the business mailbox gets an alert for every call-back
request, message and online application. Alerts are sent in the background (a slow mail server never delays the
visitor) and never contain ID numbers. Email stays switched off while a username is set without a password, so a
half-finished setup doesn't show a button that would fail.

## Address suggestions

The application form's **Street address** box suggests addresses as people type.

| Environment variable | Default | Purpose |
|---|---|---|
| `ADDRESS_SEARCH_PHOTON` | `true` | Free suggestions from [Photon](https://photon.komoot.io) (OpenStreetMap data). `false` switches suggestions off entirely, unless a Google key is set. |
| `PHOTON_BASE_URL` | `https://photon.komoot.io` | For a self-hosted Photon server |
| `GOOGLE_PLACES_API_KEY` | *(empty)* | When set, Google Places API (New) is used instead of Photon |
| `GOOGLE_PLACES_BASE_URL` | `https://places.googleapis.com` | Only changed for testing |

**Photon** needs no account and costs nothing, but allows fair use only and has no uptime guarantee. It knows most
street names, including township streets and sections, but few house or stand numbers, so the number the person typed
is kept when they pick a street. Ward and council names are left out of addresses.

**Google** has better coverage but is paid per use:

1. In [Google Cloud](https://console.cloud.google.com/), create a project with billing (a card is required), enable
   **Places API (New)**, and create an API key.
2. Restrict the key to Places API (New), and to your server's IP address if it has a fixed one.
3. Set a **daily quota** as a spending cap, and check Google's current pricing.
4. Set `GOOGLE_PLACES_API_KEY` and restart. One address search (all the typing plus the pick) is billed as one session.

Either way, lookups go through the server, so keys never reach the browser, and they are rate limited per visitor.
Only the typed address leaves the server, and the privacy notice names whichever service is in use.

## First admin account and recovery

| Environment variable | Default | Purpose |
|---|---|---|
| `ADMIN_USERNAME` | `admin` | Username of the first super admin |
| `ADMIN_PASSWORD` | *(empty)* | Its password, **only used when the database has no admins yet**. If empty, a temporary password is generated and printed in the log, and must be changed at first sign-in. |
| `ADMIN_RESET` | `false` | `true` gives the `ADMIN_USERNAME` account a new temporary password on start-up (printed in the log), makes it an active super admin and requires a new password at sign-in. Remove it again afterwards. See [Deployment](deployment.md#recovering-a-locked-out-super-admin). |

## Plans and prices

Plans live in [`backend/src/main/resources/application.yml`](../backend/src/main/resources/application.yml) under
`app.plans`. The website and dashboard read them from the server, so prices are changed in one place.

```yaml
- id: family                 # used in links such as /apply?plan=family; don't change once live
  name: Family Plan
  cover: 15000               # rand
  premium: 185               # rand per month
  spouse: true               # can a spouse be added?
  max-children: 5
  max-extended: 0            # parents, in-laws, siblings, grandparents, other
  featured: true             # shown as "Most popular"
  summary: You, your spouse and up to 5 children.
  features:
    - R15 000 cover for main member & spouse
```

Existing applications keep the plan name, cover and premium they were submitted with.

## Business details on the website

[`frontend/src/config/site.ts`](../frontend/src/config/site.ts) holds the phone numbers, email, address, office hours
and **`fspNumber`**. The "Authorised Financial Services Provider · FSP No." line stays hidden until `fspNumber` is
filled in.

If the phone numbers change, also update:
- the structured data (for search engines) in [`frontend/index.html`](../frontend/index.html);
- the server's own error pages, [`frontend/public/error/4xx.html`](../frontend/public/error/4xx.html) and
  [`5xx.html`](../frontend/public/error/5xx.html).

## Website build settings

| File | Setting | Purpose |
|---|---|---|
| `frontend/.env.production` | `VITE_SITE_URL` | The real domain, used in canonical links and social-media previews. **Set before `npm run build`.** |
| `frontend/.env` | `VITE_SITE_URL` | The same for local development |
| *(environment)* | `BACKEND_URL` | Dev server only: which backend `npm run dev` talks to. Default `http://localhost:8080`. |
