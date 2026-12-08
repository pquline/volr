<p align="center">
  <img src="public/logo.png" alt="volr logo" width="60" />
</p>

<h1 align="center">volr</h1>
<p align="center"><em>Public Transport Disruption Reporter</em></p>

<p align="center">
  A modern web application for reporting and tracking public transport disruptions.<br/>
  Built with Next.js, TypeScript, and PostgreSQL.
</p>

<p align="center">
  <a href="https://volr.cc">
    <img src="public/og.png" alt="volr banner: Contrôle surprise. Une perturbation à votre station ? Vérifiez sur volr.cc" width="720" />
  </a>
</p>

---

## ✨ Features

- 🚌 Real-time disruption reporting for public transport lines
- 🌍 Multi-city support
- 📱 Responsive design for mobile and desktop
- 🎨 Modern UI with dark mode support
- 🔍 Searchable line and station selection
- 🔒 Secure API endpoints

## 🛠️ Tech Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Styling**: Tailwind CSS with shadcn/ui components
- **Form Handling**: React Hook Form with Zod validation
- **State Management**: React Hooks
- **API**: Next.js API Routes with middleware protection
- **Development**: Turbopack for fast development
- **Notifications**: Sonner toast notifications
- **UI Components**: Radix UI primitives

## 📋 Prerequisites

- Node.js 18+ and [Yarn 1](https://classic.yarnpkg.com) (the project uses `yarn.lock`)
- Docker or Podman (for the local database)

## 🚀 Getting Started

### Local Development Setup

```bash
git clone https://github.com/pquline/volr.git
cd volr
yarn install
yarn dev:setup   # local Postgres + migrations + line data + demo reports
yarn dev         # http://localhost:3000
```

`dev:setup` creates `.env` from `template.env`, starts a `volr-dev-db` Postgres container,
applies migrations, imports `lines.json` and adds a few demo reports. It is safe to re-run
(it resets the data) and refuses to run if `DATABASE_URL` is not a local database.

Useful while testing:

```bash
yarn db:seed                    # add demo reports again
npx prisma studio               # browse the database
curl -H "Authorization: Bearer dev-cron-secret" http://localhost:3000/api/cleanup   # run the cleanup job
```

### Database changes

```bash
npx prisma migrate dev --name <change>   # create and apply a migration locally
```

Migrations are **not** applied by the Vercel build. Before deploying a change that includes a
new migration, apply it to Supabase using the **direct** connection string
(Supabase → Project Settings → Database → Connection string → "Direct connection"):

```bash
DATABASE_URL="<supabase direct connection string>" npx prisma migrate deploy
```

Every table in the `public` schema must have Row-Level Security enabled, or Supabase's Data API
lets anyone with the public anon key read and change it. The app only uses Prisma (which connects
as the table owner and is not affected by RLS), so a new table just needs this line in its
migration, with no policy:

```sql
ALTER TABLE "MyNewTable" ENABLE ROW LEVEL SECURITY;
```

### Production Deployment

1. Build the application:
   ```bash
   npm run build
   ```

2. Start the production server:
   ```bash
   npm run start
   ```

## 📁 Project Structure

```
volr/
├── actions/          # Server actions for data operations
├── app/             # Next.js app router pages and API routes
├── components/      # React components
├── lib/            # Utility functions and shared code
├── prisma/         # Database schema and migrations
├── public/         # Static assets
├── scripts/        # Utility scripts
└── types/          # TypeScript type definitions
```

## 💾 Database Schema

### Line Model
- Represents a public transport line
- Fields: id, city, name, order, type, stations
- Supports multiple cities and line types

### Entry Model
- Represents a disruption report
- Fields: id, city, station, comment, lineId, lineName
- Tracks edit history and timestamps

## 👨‍💻 Development

### Available Scripts

- `npm run dev` - Start development server with Turbopack
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run dev:setup` - Start and fill a local database
- `npm run db:seed` - Add demo reports to the local database
- `npm run import` - Import line data (⚠️ deletes all existing lines and reports first)

### Report cleanup

Reports expire 4 hours after their last activity (or when their score reaches −10).
The public API already hides expired reports, so they disappear for users right away.
Deleting them from the database is done by `GET /api/cleanup`, which Vercel Cron calls
once a day (see `vercel.json`).

Set `CRON_SECRET` in the Vercel project's environment variables (e.g. `openssl rand -hex 32`);
Vercel sends it automatically as a Bearer token. To run it by hand:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://<your-domain>/api/cleanup
```

<details>
<summary>Alternative: run the cleanup inside Supabase with pg_cron</summary>

Enable the `pg_cron` extension (Database → Extensions), then run once in the SQL editor:

```sql
select cron.schedule('volr-cleanup', '*/15 * * * *', $$
  delete from "Entry" where "updatedAt" < now() - interval '4 hours' or votes <= -10;
  delete from "Line" l where l."isCustom" and not exists (select 1 from "Entry" e where e."lineId" = l.id);
  delete from "RateLimitHit" where "createdAt" < now() - interval '24 hours';
$$);
```

Keep the thresholds in sync with `lib/retention.ts`.
</details>

### Database Management

- Use Prisma Studio for database management:
  ```bash
  npx prisma studio
  ```

- Reset database and apply migrations:
  ```bash
  npx prisma migrate reset
  ```

### Code Quality

- Run ESLint:
  ```bash
  npm run lint
  ```

- Format code:
  ```bash
  npm run format
  ```

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

Before opening a PR, run `yarn lint` and `npx tsc --noEmit`. If you change any UI text,
update both `messages/en.json` and `messages/fr.json` (sentence case, e.g. "Report a disruption").

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) – React framework with SSR, ISR, and API routes
- [Prisma](https://www.prisma.io/) – Type-safe ORM for Node.js and TypeScript
- [Supabase](https://supabase.com/) - Open source Firebase alternative with Postgres and Realtime APIs
- [Vercel](https://vercel.com/) – Edge-first deployment platform optimized for frontend frameworks
- [shadcn/ui](https://ui.shadcn.com/) – Accessible UI components built on Radix and Tailwind
- [Tailwind CSS](https://tailwindcss.com/) – Utility-first CSS framework for rapid UI development
- [Radix UI](https://www.radix-ui.com/) – Unstyled, accessible primitives for custom component design

## 📄 License

[MIT](LICENSE). You can use, modify and share the code freely.

## 📬 Contact

For any questions or suggestions, please open an issue in the repository.
