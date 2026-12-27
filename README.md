This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Setting up

You need Node.js and a PostgreSQL database.

1. Copy `.env.example` to `.env` and fill in both values.
2. Run `npm install`, then `npx prisma generate`. For a new, empty database, also run `npx prisma db push` to create the tables.
3. Run `npm run create-admin` to create the first admin account. It asks for an email, a name and a password.
4. Start the ERP, sign in, and add everyone else under Settings > Users & Roles.

If an admin loses their password, run `npm run create-admin` again with the same email.

### Going live

- Set `DATABASE_URL` and a new `JWT_SECRET` on the server. Without `JWT_SECRET` nobody can sign in.
- Choose the same region for the server and the database. Every save makes several trips between them, so a long distance makes the ERP slow.
- Run `npm run create-admin` with `DATABASE_URL` set to the live database. It prints the database it is about to change.
- Changing `JWT_SECRET` later signs everyone out and stops the calendar links that booking sites use. Copy the new links from the Channel Manager.
- When an update changes `prisma/schema.prisma`, run `npx prisma db push` with `DATABASE_URL` set to the live database before the new version goes live. It adds what is missing, and stops to ask before anything that would lose data.

### Property photos

Photos are kept in the database, so there is no file storage to set up. The browser makes each one smaller first, to about 0.5 MB, and a property can have up to 40. With more than about a thousand photos, file storage becomes the cheaper place for them: only `app/api/properties/[id]/photos` writes the files and only `app/api/photos/[id]` reads them.

### Adding an API route

`proxy.ts` refuses every `/api` request that isn't signed in, apart from the short list at its top. Start each new handler with `denyUnlessSignedIn` too, which checks the staff list and, if you pass roles, the person's role.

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

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
