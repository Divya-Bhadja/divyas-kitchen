# Divya's Kitchen — Fresh Salad Pre-Order & Weekly Subscription Platform

A production-ready, mobile-first pre-ordering, weekly subscription, UPI payment verification, and kitchen preparation web application for **Divya's Kitchen**.

## Business Rules Summary
- **Operating Days:** Monday to Saturday (Sunday is a holiday; website remains open for ordering).
- **Serving Window:** 6:00 AM – 8:00 AM (Asia/Kolkata).
- **Packaging:** 250ml Bagasse Bowl with a wooden spoon.
- **Single Orders:** 2 to 5 calendar days in advance, Monday–Saturday.
- **Weekly Subscription:** 6 fresh meals (Mon–Sat), always starting the next Monday. Meal swaps allowed up to 2 days before the serving date.
- **Capacity:** First-come-first-served allocation upon admin payment verification. Pending payments never consume capacity.

## Tech Stack
- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS v4 (Organic Fine-Dining palette & typography)
- **Database:** Neon PostgreSQL + Prisma ORM
- **Authentication:** Auth.js / NextAuth.js v5 (Google OAuth)
- **Email:** Resend
- **Validation:** Zod + React Hook Form
- **Testing:** Vitest

---

## Prerequisites
- Node.js 20+
- npm
- A [Neon PostgreSQL](https://console.neon.tech) database
- A [Google Cloud](https://console.cloud.google.com) OAuth 2.0 Client
- A [Resend](https://resend.com) account and API key

---

## Local Development Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Fill in the required variables:
- `DATABASE_URL`: Neon PostgreSQL pooled/direct connection string (`?sslmode=require`)
- `AUTH_SECRET`: Generate with `npx auth secret`
- `AUTH_GOOGLE_ID` & `AUTH_GOOGLE_SECRET`: From Google Cloud Console → APIs & Services → Credentials. Add `http://localhost:3000/api/auth/callback/google` as an Authorized Redirect URI.
- `AUTH_TRUST_HOST`: `true`
- `ADMIN_EMAILS`: Comma-separated list of authorized admin emails (e.g. `bhadjadivya5@gmail.com`)
- `RESEND_API_KEY`: From Resend Dashboard → API Keys
- `EMAIL_FROM`: Verified sender address in Resend
- `NEXT_PUBLIC_APP_URL`: `http://localhost:3000`

### 3. Run database migrations & seed
```bash
npx prisma migrate dev --name init
npm run db:seed
```

### 4. Start the development server
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## Testing
Run the business logic unit test suite:
```bash
npm test
```

---

## Vercel Deployment & Production Migrations

1. Push this repository to GitHub and import it into Vercel.
2. Connect your **Neon PostgreSQL** database via Vercel Marketplace (or add `DATABASE_URL` in Vercel Environment Variables).
3. Add all environment variables from `.env.example` to Vercel (updating `NEXT_PUBLIC_APP_URL` and Google OAuth redirect URI to your production domain `https://your-domain.vercel.app/api/auth/callback/google`).
4. **Production Database Migrations:**
   Do **not** use `prisma db push` in production. Run versioned migrations:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
5. Deploy via Vercel (`vercel --prod` or git push).

---

## Troubleshooting
- **Prisma Client not found:** Run `npx prisma generate`.
- **Google OAuth redirect mismatch:** Verify `https://<your-domain>/api/auth/callback/google` is listed in Google Cloud Console.
- **Admin access redirects to `/admin` -> `/`:** Ensure your signed-in Google email is listed in `ADMIN_EMAILS` (case-insensitive).
- **Emails not sending:** Verify `RESEND_API_KEY` and that `EMAIL_FROM` uses a domain verified in Resend.
# divyakitchen
