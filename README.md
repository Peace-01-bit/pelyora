# Pelyora

## Stack

- Next.js 16 App Router and React 19
- Tailwind CSS 4 and local shadcn/ui components
- Neon Serverless PostgreSQL with Prisma ORM 7 and its Neon adapter
- Better Auth for account sessions and admin roles
- Zod validation with React Hook Form

## Set up locally (Windows PowerShell)

1. Create a Neon PostgreSQL project and copy its pooled connection string and direct connection string.
2. Copy `.env.example` to `.env.local` and fill in `DATABASE_URL` and `DIRECT_URL`. Generate a private Better Auth secret:

```powershell
Copy-Item .env.example .env.local
$secret = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
Add-Content .env.local "BETTER_AUTH_SECRET=$secret"
```

3. Install dependencies and prepare the database:

```powershell
npm install --legacy-peer-deps
npm run db:generate
npm run db:migrate -- --name init
npm run db:seed
```

4. Start the app:

```powershell
npm run dev
```

Open <http://localhost:3000> for the shop and `/account` for account registration/sign-in.

## Admin catalogue

Create `.env.local` in the `pelyora` app folder with your Neon `DATABASE_URL`, then register your account at `/account`. From the outer `PELYORA` folder, promote that exact registered email:

```powershell
npm run admin:promote -- your-email@example.com
```

Then sign in at `/admin` using the same email and the password you chose during registration. Only accounts with Better Auth's `admin` role can create, edit, or delete perfumes. Catalogue data is stored in Neon and is shared by all shoppers connected to the app.

## Project setup notes

- `.env.local` contains secrets and is ignored by Git. Never commit Neon credentials or `BETTER_AUTH_SECRET`.
- Prisma uses `DATABASE_URL` for pooled runtime access and `DIRECT_URL` for migrations.
- The sample perfume catalogue is loaded by `npm run db:seed` and is initialized once on the first shop request if the database is empty. A catalogue deliberately cleared by an administrator stays empty.
- Cart contents remain in each shopper's browser; account and perfume records are in PostgreSQL.


## Cinematic landing and online checkout

- A first-visit, muted looping Pelyora intro opens before the shop and can be skipped or entered with **Shop now**. A [Pexels fragrance clip](https://www.pexels.com/video/elegant-perfume-bottling-with-mist-effect-33233537/) by Mihaela Claudia Puscas plays for about 15 seconds and loops beneath the Pelyora title and gold overlay; the generated local poster remains visible if video autoplay is unavailable. The clip is hosted by Pexels, so playback requires internet access. See the [Pexels license](https://www.pexels.com/license/).
- The bag continues to checkout where customers enter their contact and delivery details. The server creates a pending order using current database prices and redirects to Paystack's hosted checkout.
- The return page verifies the transaction server-side against its order reference, expected amount, and currency before marking it paid. A signed `/api/payments/webhook` endpoint also reconciles successful transactions if the customer closes the return page.
- Paid orders send an email receipt through Resend when `RESEND_API_KEY` and a verified `RECEIPT_FROM_EMAIL` are configured. Payment confirmation does not depend on email delivery.

Add these settings to `pelyora/.env.local` (the names and placeholders are in `.env.example`): `APP_URL`, `PAYSTACK_SECRET_KEY`, `RESEND_API_KEY`, and `RECEIPT_FROM_EMAIL`. Use a Paystack test secret key while developing. Configure the Paystack webhook URL as `https://<your-domain>/api/payments/webhook` after deployment. The shop's saved cart stays in the browser until Paystack checkout is successfully initialized.

Before using the catalogue and checkout, run `npm run db:generate`, then apply the Prisma schema with `npm run db:migrate -- --name init` for a new database. For a database with existing migrations, run `npm run db:migrate -- --name catalogue_orders` to add the new catalogue-state and order tables. You may then run `npm run db:seed` to load the sample perfumes.




