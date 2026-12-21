# Deployment and operations

- [How it runs in production](#how-it-runs-in-production)
- [Building](#building)
- [Going live checklist](#going-live-checklist)
- [HTTPS and a reverse proxy](#https-and-a-reverse-proxy)
- [Backups](#backups)
- [Updating to a new version](#updating-to-a-new-version)
- [Logs and health](#logs-and-health)
- [Recovering a locked-out super admin](#recovering-a-locked-out-super-admin)

---

## How it runs in production

One Java program serves everything: the website, the admin dashboard and the API. The React website is built into
the backend's `static` folder, so there is a single `.jar` file to run. It needs **Java 21 or newer**. The database
is either the built-in H2 file (`backend/data/`) or PostgreSQL/Supabase (see
[Configuration → Database](configuration.md#database)).

## Building

```powershell
cd frontend
npm ci                       # first time, or after dependencies change
npm run build                # type-checks, then writes the website into backend/src/main/resources/static
cd ..\backend
.\mvnw.cmd -B package        # runs the tests and builds target\astute-funerals-0.0.1-SNAPSHOT.jar
```

Set `VITE_SITE_URL` in `frontend/.env.production` to the real domain **before** `npm run build`.

Run it:

```powershell
java -jar target\astute-funerals-0.0.1-SNAPSHOT.jar
```

On macOS or Linux use `./mvnw` and `export NAME=value` for settings.

## Deploying on Render (Docker)

The `Dockerfile` in the project root builds the website and the server into one container.

**Quickest way:** in Render choose **New → Blueprint** and pick the repository. `render.yaml` sets up the service
(Docker, Frankfurt, Starter plan, health check) and asks only for the secret values in step 2.

1. In Render, choose **New → Web Service**, connect the GitHub repository and pick the **Docker** runtime.
   Render finds the `Dockerfile` by itself.
2. Use **PostgreSQL/Supabase** for the data. Render's disk is wiped on every deploy, so the built-in H2 file would
   lose every application. Set these environment variables:

   | Variable | Value |
   |---|---|
   | `SPRING_PROFILES_ACTIVE` | `supabase` |
   | `DB_URL` | Supabase **Session pooler** address, `jdbc:postgresql://…:5432/postgres?sslmode=require` |
   | `DB_USERNAME` / `DB_PASSWORD` | from Supabase |
   | `ADMIN_PASSWORD` | the first admin's password (change it after signing in) |
   | `COOKIE_SECURE` | `true` |
   | `SITE_URL` | the public address, e.g. `https://astutefunerals.co.za` |
   | `VITE_SITE_URL` | the same address (used when the website is built) |

   Render sets `PORT` itself and provides HTTPS.
3. Choose a paid instance type: a free one sleeps when idle, so the first visitor waits about a minute.
4. Health check path: `/api/meta`.
5. Add your domain under **Settings → Custom Domains** and create the DNS record Render shows.

Every push to the branch Render watches (usually `main`) builds and deploys a new version. The Docker build skips
the tests to stay within Render's limits, so run `.\mvnw.cmd test` before pushing.

## Going live checklist

- [ ] Serve the site over **HTTPS** and set `COOKIE_SECURE=true`.
- [ ] Set `SITE_URL` (server) and `VITE_SITE_URL` (website build) to the real domain.
- [ ] Choose the database. For PostgreSQL/Supabase, follow [Configuration → Database](configuration.md#database).
- [ ] Set `ADMIN_PASSWORD` for the first start, or read the temporary password from the log, then sign in and change it.
- [ ] Fill in `fspNumber` in `frontend/src/config/site.ts`.
- [ ] Have the **privacy notice** (`/privacy`, `frontend/src/pages/Privacy.tsx`) checked.
- [ ] Fill in the email settings if you want server-sent replies and new-enquiry alerts.
- [ ] Decide on address suggestions: free Photon (default), Google (key + daily quota), or off.
- [ ] Set up **regular backups** (below).
- [ ] Submit `https://your-domain/sitemap.xml` in Google Search Console.

## HTTPS and a reverse proxy

Put Nginx, Caddy or your host's HTTPS in front of the app on port 8080. The app honours `X-Forwarded-For` and
`X-Forwarded-Proto`, so visitor addresses (used for rate limiting) and HTTPS links are correct. Example with Caddy:

```
www.your-domain.co.za {
    reverse_proxy localhost:8080
}
```

Then start the app with `COOKIE_SECURE=true` and `SITE_URL=https://www.your-domain.co.za`.

The app already sends a Content Security Policy, `X-Frame-Options: DENY`, a strict referrer policy and
`X-Content-Type-Options: nosniff`.

## Backups

The database holds personal information (POPIA). Keep backups encrypted and access-controlled.

- **H2 file (default):** stop the app, copy `backend/data/astute.mv.db` somewhere safe, start the app. To restore,
  stop the app and put the copy back.
- **PostgreSQL/Supabase:** use `pg_dump` (or Supabase's scheduled backups) for the `astute` schema.
- Also keep a copy of `backend/config/application.yml` (it holds your secrets) in a password manager or vault.

The **Export to Excel** button is for working with the data, not a backup: it can't be restored.

## Updating to a new version

1. Back up the database.
2. Get the new code (`git pull`), then build as above.
3. Stop the old app and start the new `.jar`. New tables and columns are added automatically on start-up.

## Logs and health

The app logs to the console. Run it under a service manager (systemd, NSSM on Windows, or your host's process
manager) that restarts it and keeps the logs.

Worth watching for:

- `ERROR … Unhandled error`: a real fault; the stack trace follows.
- `Could not email the staff alert`: the mail server rejected an alert (check the email settings).
- `Address suggestions unavailable`: Photon or Google didn't answer; people can still type their address.

A quick health check: `GET /api/meta` should return `200` with the list of plans.

## Recovering a locked-out super admin

If the only super admin has forgotten their password (passwords are stored hashed, so nobody can read them back):

1. Stop the app.
2. Start it once with `ADMIN_RESET=true`:
   ```powershell
   $env:ADMIN_RESET = "true"; java -jar target\astute-funerals-0.0.1-SNAPSHOT.jar
   ```
3. In the log, find `has a new temporary password: '…'`.
4. Sign in at `/admin` with the `ADMIN_USERNAME` account (default `admin`) and that password, then choose a new one.
5. Stop the app, remove the setting (`Remove-Item Env:ADMIN_RESET`), and start it normally. Otherwise every restart
   issues a new password.

Applications, messages and other team members are not affected. The account is made an active super admin again,
in case it had been demoted or deactivated.
