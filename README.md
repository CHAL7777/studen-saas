This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Environment Variables

Create a `.env` file with:

```bash
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...
CLERK_SECRET_KEY=...

# Prisma runtime URL (use pooled URL on Supabase/Vercel):
DATABASE_URL="postgresql://USER:PASSWORD@HOST:6543/postgres?pgbouncer=true&connection_limit=1&sslmode=require"

# Prisma CLI URL for db push / migrate (use direct URL on Supabase):
DIRECT_URL="postgresql://USER:PASSWORD@HOST:5432/postgres?sslmode=require"

# PRISMA_ACCELERATE_URL="prisma://accelerate.prisma-data.net/?api_key=..."
```

If neither `DATABASE_URL` nor `PRISMA_ACCELERATE_URL` is set, Prisma-backed pages (for example `/dashboard`) will fail at runtime.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

1. Push this repo to GitHub/GitLab/Bitbucket.
2. In Vercel, click **Add New Project** and import the repo.
3. Keep framework preset as **Next.js**.
4. In **Build & Development Settings**, set **Build Command** to `npm run vercel-build`.
5. Add these environment variables in Vercel Project Settings:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
   - `DATABASE_URL` (Supabase pooler URL)
   - `DIRECT_URL` (Supabase direct URL, for Prisma CLI commands)
   - `API_KEY` (or `HUGGINGFACE_API_KEY`)
   - `HF_MODEL` (optional; defaults are built in)
6. Deploy.

Notes:
- `postinstall` runs `prisma generate` automatically during Vercel build.
- `npm run vercel-build` runs `prisma db push` before `next build` on each deploy.
- This project resolves Prisma CLI datasource as `DIRECT_URL` first, then `DATABASE_URL`.

Reference: [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying)
