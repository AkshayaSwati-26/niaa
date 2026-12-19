# Supabase PostgreSQL setup

## Connection settings

Open the Supabase project dashboard and select **Connect**. Copy the project’s Transaction pooler connection into `DATABASE_URL`. For this Prisma 5 application, append `pgbouncer=true` and start with `connection_limit=1` for a serverless deployment. Preserve the other parameters supplied by the dashboard.

Copy the Session pooler connection into `DIRECT_URL` for migrations. The direct database connection is also suitable when reachable from the machine running Prisma. The shared pooler uses port 6543 for transaction mode and 5432 for session mode. Copy the hostname from the dashboard because the pooler cluster cannot be inferred from the region.

Keep the values in the local `.env` or your deployment environment. Do not commit them or paste passwords into chat.

This repository’s current local `.env` points to Docker PostgreSQL on port 5433. It does not yet contain Supabase connection strings. The local `DIRECT_URL` matches that local database so development continues to work.

## Apply the schema

After setting both URLs to the intended Supabase project, inspect its existing schema and migration history before applying migrations. An existing database created with `db push` may need a reviewed migration baseline. Do not reset an existing database without confirming it is disposable.

For a new, empty project, run

```powershell
npm run db:migrate
npm run db:seed
```

The seed updates catalog records and creates the OWNER from `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Review the seed before using it on a database containing real catalog data.

## References

- [Supabase Prisma guide](https://supabase.com/docs/guides/database/prisma)
- [Supabase PostgreSQL connection types](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [Prisma database connections](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections)
