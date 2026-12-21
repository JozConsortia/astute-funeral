# API reference

All endpoints exchange JSON. Changes (POST, PATCH, DELETE) need the CSRF token:

1. `GET /api/csrf` (or any request) sets the `XSRF-TOKEN` cookie.
2. Send its value in the `X-XSRF-TOKEN` header with every change.

Admin endpoints use the session cookie set by `POST /api/admin/login`.

**Errors** always look like:

```json
{ "error": "Please correct the highlighted fields.", "errors": { "beneficiary.phone": "Enter a valid phone number." } }
```

| Status | Meaning |
|---|---|
| `400` | Malformed request (bad JSON, a word where a number belongs) |
| `401` | Not signed in, or the account was deactivated |
| `403` | Not allowed (role, missing CSRF token, or a temporary password must be changed first) |
| `404` | Not found |
| `405` | Wrong method |
| `409` | Not allowed by a safety rule (e.g. removing the last super admin) |
| `422` | Validation failed; `errors` maps field paths to messages |
| `429` | Rate limit reached; see `Retry-After` |

---

## Public

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/meta` | Plans and option lists (provinces, titles, genders, marital statuses, relationships, payment methods, debit days, statuses, admin roles, reply channels) and `addressSearch` (`"google"`, `"openstreetmap"` or `""`) |
| `GET` | `/api/csrf` | Sets the CSRF cookie |
| `POST` | `/api/applications` | Submit an application. Returns `201 {"reference": "AF-261126-KV2E"}`. Rate limit 10/h. |
| `POST` | `/api/contact` | Send a message or call-back request. `201`. Rate limit 5/h. |
| `POST` | `/api/address/suggest` | `{"input", "session"}` → up to 5 `{"id", "main", "secondary", "address"}`. Rate limit 150/h. |
| `POST` | `/api/address/details` | `{"id", "session"}` → `{"street", "city", "province", "postalCode"}` (Google only; Photon suggestions already carry `address`). Rate limit 40/h. |
| `GET` | `/sitemap.xml`, `/robots.txt` | For search engines |

### Application body

```json
{
  "plan": "family",
  "title": "Ms", "firstName": "Lerato", "lastName": "Mokoena",
  "idNumber": "8802140451080", "dateOfBirth": "1988-02-14", "gender": "female", "maritalStatus": "married",
  "phone": "082 555 0101", "altPhone": "", "email": "lerato@example.com",
  "address": "25 Example Street, Danville", "city": "Pretoria", "province": "Gauteng", "postalCode": "0183",
  "dependants": [
    { "relationship": "SPOUSE", "firstName": "Sipho", "lastName": "Mokoena", "idNumber": "8506305123088", "dateOfBirth": "1985-06-30" }
  ],
  "beneficiary": { "firstName": "Sipho", "lastName": "Mokoena", "idNumber": "8506305123088", "relationship": "Spouse", "phone": "083 555 0202" },
  "paymentMethod": "DEBIT_ORDER", "debitDay": "25",
  "consent": true, "declaration": true,
  "signature": "data:image/png;base64,iVBORw0KGgo...",
  "website": ""
}
```

- `plan`: a plan `id` from `/api/meta`.
- `gender`, `maritalStatus`, `relationship`, `paymentMethod`, `debitDay`: values from `/api/meta`.
- Dependant relationships: `SPOUSE`, `CHILD`, `PARENT`, `PARENT_IN_LAW`, `SIBLING`, `GRANDPARENT`, `OTHER_EXTENDED`.
  Children need a date of birth but not an ID number.
- `beneficiary.relationship` is free text (2–40 characters).
- `debitDay` is ignored for `EFT`.
- `signature`: the applicant's signature drawn on screen, as a PNG `data:` URL (up to 500 KB, at most 4000 px a side,
  with enough ink to not be an empty box). **Required** on `/api/applications`; optional on
  `/api/admin/applications`, where leaving it out marks the signature outstanding. The server records the time, the
  request's IP address and browser with it, and stores a re-encoded copy of the image.
- `website` is a honeypot: leave it empty.

### Contact body

```json
{ "name": "Grace Molefe", "phone": "083 111 2222", "email": "grace@example.com",
  "subject": "Question about the Family Plan", "message": "Can my mother be added?", "website": "" }
```

An email address or a phone number is required. The message must be at least 10 characters. A subject of
`Call-back request` marks a call-back.

## Admin (signed in)

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/admin/login` | `{"username", "password"}` → your profile. Rate limit 8 per 15 min. |
| `POST` | `/api/admin/logout` | Sign out |
| `GET` | `/api/admin/me` | Your profile: username, full name, email, role, `emailEnabled`, `mustChangePassword` |
| `PATCH` | `/api/admin/me` | `{"fullName", "email"}` |
| `POST` | `/api/admin/password` | `{"current", "next"}` |
| `GET` | `/api/admin/stats` | Overview figures, counts per plan and recent applications |
| `GET` | `/api/admin/applications` | List. Query: `q` (name, ID, reference, phone), `status`, `plan`, `period=month`, `page` (15 per page) → `{"rows", "total", "page", "pages"}` |
| `GET` | `/api/admin/applications.xlsx` | Excel export with the same filters |
| `POST` | `/api/admin/applications` | Capture an applicant (same body as the public form) |
| `GET` | `/api/admin/applications/{id}` | Full details |
| `PATCH` | `/api/admin/applications/{id}` | `{"status", "notes"}` |
| `DELETE` | `/api/admin/applications/{id}` | Delete permanently (with its signature) |
| `GET` | `/api/admin/applications/{id}/signature` | The signature image (`image/png` drawn, `image/jpeg` paper), `404` if unsigned. Not cached. |
| `POST` | `/api/admin/applications/{id}/signature` | Add the signature of an unsigned application: `{"type": "DRAWN", "image": "data:image/png;base64,..."}` (signed on screen with the client present) or `{"type": "PAPER", "image": "data:image/jpeg;base64,..."}` (photo of the signed paper form, JPEG or PNG up to 3 MB). `409` if already signed: a signature is never replaced. |
| `GET` | `/api/admin/messages` | The latest 200 messages with their replies |
| `PATCH` | `/api/admin/messages/{id}` | `{"read": true \| false}` |
| `DELETE` | `/api/admin/messages/{id}` | Delete with its replies |
| `POST` | `/api/admin/messages/{id}/replies` | `{"body", "channel"}`. Channel `EMAIL` sends it from the server (needs email set up); `EMAIL_APP`, `WHATSAPP` and `PHONE` only record the reply. |

## Super admin

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/admin/users` | All team members |
| `POST` | `/api/admin/users` | `{"fullName", "username", "email", "role"}` → the new user and a one-time `temporaryPassword` |
| `PATCH` | `/api/admin/users/{id}` | `{"fullName", "email", "role", "active"}` |
| `POST` | `/api/admin/users/{id}/password` | Issue a new temporary password |
| `DELETE` | `/api/admin/users/{id}` | Delete the account |

Roles: `ADMIN`, `SUPER_ADMIN`. You can't demote, deactivate or delete yourself, and there must always be one active
super admin (`409` otherwise).
