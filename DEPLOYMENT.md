# Deploying to Vercel

## Required environment variables

Configure these in the Vercel project's **Settings > Environment Variables** for every environment you use:

- `DATABASE_URL`: the connection string for your hosted PostgreSQL database.
- `JWT_SECRET`: a private random secret of at least 32 bytes. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and enter it directly in Vercel; do not commit it.

The app intentionally refuses to use its local development JWT secret in production.

## Initialize the database

Before deploying, connect this project locally to the hosted database using a private `.env` file and apply the schema once:

```powershell
npm run db:push
```

Do not commit `.env`; it is ignored by Git. Back up any database containing real data before applying schema changes.

## Deploy

1. Push the project to a GitHub repository.
2. In Vercel, choose **Add New > Project** and import that repository.
3. Keep the detected Next.js framework preset and default build command (`npm run build`).
4. Add `DATABASE_URL` and `JWT_SECRET` in Vercel before the first deployment.
5. Deploy, then check `/api/health` to verify the app can reach PostgreSQL.

The `/api/seed` endpoint creates demo users with a known demo password. Use only a separate demo database with synthetic data if you expose that endpoint publicly; do not seed a database containing real customer information.
