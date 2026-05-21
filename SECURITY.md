# Security & Production Deployment Guide — Newbirth Institute

This document covers the security posture, configuration steps, and deployment notes for the Newbirth Institute web app.

## 1. Authentication & RBAC

- Roles live in a dedicated `user_roles` table (never on `profiles`) — prevents privilege-escalation attacks.
- Role checks use the `has_role(user_id, role)` SECURITY DEFINER function — referenced from every admin RLS policy.
- `ProtectedRoute adminOnly` validates the role from the database, not from local storage.
- Sessions are managed by Supabase with auto-refresh; the auth listener is set up before `getSession()` to avoid race conditions.
- **Strong passwords**: enforced client-side (8+ chars, upper/lower/number) and server-side (HIBP leaked-password check enabled).
- **Email verification**: required on signup (no auto-confirm).
- **Forgot password / Reset password**: `/auth` → "Forgot password?" → email link → `/reset-password`.

## 2. Row-Level Security (RLS)

Every table has RLS enabled. Highlights:

| Table | Student | Admin |
|---|---|---|
| `profiles` | view + update own | view all |
| `user_roles` | view own | full |
| `course_applications` | create + view own | full |
| `student_enrollments` | view own | full |
| `student_documents` | view own | full |
| `broadcast_documents` | view all (auth) | full |
| `posts` | view all (incl. anon) | full |
| `admin_notifications` | — | full |

Storage buckets:
- `public-files` — public read; admin-only write.
- `student-files` — owner read (folder = `userId/...`); admin-only write.
- `broadcast-files` — authenticated read; admin-only write.

## 3. CAPTCHA (Cloudflare Turnstile)

To enable bot protection on login/signup/contact/apply:

1. Create a Turnstile site at https://dash.cloudflare.com/?to=/:account/turnstile.
2. Add the **Site Key** as a build env var `VITE_TURNSTILE_SITE_KEY` (Workspace Settings → Build Secrets).
3. Add the **Secret Key** in Supabase Auth settings under **Bot and Abuse Protection → Captcha** so Supabase Auth verifies the token automatically on `signUp`/`signInWithPassword`.

If `VITE_TURNSTILE_SITE_KEY` is not set, the widget is hidden and forms still function (without bot protection).

## 4. Secrets & Environment Variables

**Safe in the client bundle (publishable):**
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` (anon key)
- `VITE_SUPABASE_PROJECT_ID`
- `VITE_TURNSTILE_SITE_KEY`

**NEVER ship to the client (server-only secrets):**
- `SUPABASE_SERVICE_ROLE_KEY` — used only inside edge functions.
- `TURNSTILE_SECRET_KEY` — configured in Supabase Auth dashboard.
- `LOVABLE_API_KEY` — used only inside edge functions.

## 5. Key Rotation

If keys are leaked:

- **Supabase anon / service role**: rotate via Lovable Cloud → Settings → Rotate API keys. The `.env` is regenerated automatically.
- **Turnstile**: regenerate the secret in Cloudflare dashboard, paste new value into Supabase Auth captcha settings.
- **`LOVABLE_API_KEY`**: rotate via the dedicated rotate tool inside Lovable.

## 6. Vercel / Production Deployment

Required env vars on the host:

```
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<anon key>
VITE_SUPABASE_PROJECT_ID=<project ref>
VITE_TURNSTILE_SITE_KEY=<optional but recommended>
```

In Supabase Auth settings, set the **Site URL** and **Additional redirect URLs** to include the production domain (so password-reset links work).

## 7. Rate Limiting

Supabase Auth provides built-in throttling for sign-in attempts and OTP requests. We do not add custom application-layer rate limiting because the platform does not yet expose stable primitives for it. If you need stricter throttling, place the app behind a CDN/edge worker (Cloudflare, Vercel Edge) and apply rate limits there.
