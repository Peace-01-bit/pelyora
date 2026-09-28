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

Register your own account at `/account`, then promote it from the app folder:

```powershell
npm run admin:promote -- your-email@example.com
```

Sign in at `/admin`. Only accounts with Better Auth's `admin` role can create, edit, or delete perfumes. Catalogue data is stored in Neon and is shared by all shoppers connected to the app.

## Project setup notes

- `.env.local` contains secrets and is ignored by Git. Never commit Neon credentials or `BETTER_AUTH_SECRET`.
- Prisma uses `DATABASE_URL` for pooled runtime access and `DIRECT_URL` for migrations.
- Eight initial sample perfumes are loaded by `npm run db:seed`.
- Cart contents remain in each shopper's browser; account and perfume records are in PostgreSQL.
