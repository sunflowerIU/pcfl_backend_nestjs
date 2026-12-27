# PCFL backend (NestJS)

NestJS 12 + Prisma 7 conversion of the Rust API in `../PCFL_BACKEND`. Feature modules live in `src/`: auth, employees, products, gallery, content, hero, board members, team members, media, ImageKit, QR, and stats. The existing HTTP paths and snake_case response fields are preserved.

## Local development

Requires Node 24 and Docker Desktop.

1. `npm install`
2. `docker compose up -d --wait` (Postgres listens on `127.0.0.1:55432`)
3. Copy `.env.example` to `.env`, set a random `JWT_SECRET`, and choose a unique `BOOTSTRAP_ADMIN_PASSWORD`. This checkout already has a local, ignored `.env` with generated secrets.
4. `npm run db:migrate`
5. `npm run start:dev`

The API listens on port 3001 with the local `.env` (8080 if `PORT` is unset). `GET /health` checks the database. The first startup creates a superadmin from the bootstrap environment values if none is active. These values only create the initial account; changing them later does not change its password. Remove them after the account is created in a deployed environment. Login sets an HTTP only JWT cookie; protected routes also accept a Bearer token.

To change your own password in production, sign in and call `POST /api/auth/change-password` with `{ "current_password": "...", "new_password": "..." }`. The new password must be 12–72 bytes. Admins can also reset another account through `POST /api/admin/employees/:id/reset-password`; only the superadmin may reset the superadmin account. Use a new unique production password instead of keeping the initial bootstrap password.

For deployment, set `ALLOWED_ORIGINS` to the frontend origins you control, `PUBLIC_SITE_URL` to the HTTPS site URL (for secure auth cookies and QR links), and `PUBLIC_API_URL` to the public API URL. The default CORS allowlist only includes localhost.

### Production container and delivery

`Dockerfile` builds the API with Node 24, generates the Prisma client, and copies only the compiled app and production dependencies into the runtime stage. `docker-compose.prod.yml` runs one API container on port 8080 with an external PostgreSQL database. Copy `.env.prod.example` to `.env.prod`, replace the placeholders with production values, and keep that file outside version control. The app must be able to reach the host in `DATABASE_URL` from inside the container; `localhost` refers to the container itself.

For a direct deployment from this checkout, run `docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build --wait`. Set `HOST_BIND` and `HOST_PORT` to change the host-side listener (defaults: `0.0.0.0:8080`). The container health check calls `/health`, which also checks database connectivity. Schema migrations are a separate, deliberate step; follow the database migration guidance below before starting against an existing production database.

The single GitHub Actions workflow, `.github/workflows/deploy.yml`, runs Prisma validation, the build, unit tests, lint, and a Docker image build on pull requests and pushes to `main` or `prod`. After CI passes on a `prod` push, it connects to the VPS over SSH, checks out the validated commit, builds the image there, and starts the API with Compose. It also supports manual runs from the `prod` branch.

To enable deployment, clone this repository on the VPS and install Docker Compose. Keep `.env.prod` in that clone's root, outside version control. Configure the GitHub repository secrets `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, and `VPS_KNOWN_HOSTS` (the trusted SSH host key entry), plus the repository variable `VPS_APP_DIR` (the absolute path to the clone). The VPS user needs permission to run Docker and update the clone. The workflow checks `/health` through Compose before reporting deployment success.

The database uses a named Docker volume. `npm run db:down` stops the container and keeps its data. Apply existing schema changes with `npm run prisma:migrate`. To create a new schema migration, edit `prisma/schema.prisma` and run `npm run prisma:migrate:dev` against a disposable local development database.

## Database migration

`prisma/migrations` contains the imported Rust schema migrations and subsequent NestJS migrations. Do not run `db:migrate` directly against an existing Rust production database: its tables already exist and its SQLx migration history is separate from Prisma's. Baseline each migration already applied there with `prisma migrate resolve --applied <migration_directory>`, then run `prisma migrate status` before deploying new migrations. Take a database backup first.

The old `20240101000002_seed` migration no longer inserts an admin or sample site content on a new database. QR and company details defaults are also no longer inserted during migration. Existing databases keep their rows; review and remove unwanted sample rows through the admin API or a database backup and targeted cleanup. The SQL of these previously applied migrations changed, so Prisma's development drift check can flag their checksums on an existing database. Do not run `prisma migrate reset` on that database. Use `npm run db:migrate` (`prisma migrate deploy`) for existing and production databases, and create new migrations only against a disposable development database.

If `/api/admin/team_members` returns 500, check `GET /health` on the API port and run `npx prisma migrate status` against the same database. The route queries `team_members`, which is created by `20261224000000_team_members`. Apply pending migrations with `npm run db:migrate`, then restart the API. The frontend at port 3000 may proxy to the API at port 3001.

## API

- Public: `/api/public/hero`, `products`, `gallery`, `content/:key`, `about`, `contact-info`, `board_members`, `team_members`, `employees`
- Auth: `/api/auth/login`, `logout`, `me`, `refresh`
- Admin: `/api/admin/products`, `gallery`, `content`, `hero`, `employees`, `board_members`, `team_members`, `stats`, `qr`, `upload`, `imagekit`

Admin collection `GET` routes for products, gallery, content, employees, board members, team members, product categories, and gallery categories accept `page` (default 1) and `limit` (default 20, maximum 100). They return `{ success, data, pagination: { page, limit, total, total_pages } }`. Invalid page or limit values return 400. Public lists retain their array response format.
- Media and redirects: `/api/media/:id`, `/r/:slug`

Active `superadmin` and `admin` accounts can use all admin routes. The superadmin is the bootstrap creator account; the API creates only admin accounts and protects the creator account from deletion, demotion, and changes by admins. The role migration deactivates existing editor/viewer accounts before converting their stored role to admin; review and reactivate them individually. Request JSON is validated with Zod. Uploaded images are limited to 5 MB and checked by MIME type and signature.

### ImageKit images

Set `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_PUBLIC_KEY`, and `IMAGEKIT_URL_ENDPOINT` in the API environment. For `gallery`, `team-member`, `board-member`, and `product`, the authenticated admin routes are:

- `POST /api/admin/imagekit/:area/upload-auth` (also available as `/:area/auth`) returns `upload_url`, `url_endpoint`, `public_key`, `token`, `expire`, `signature`, `folder`, and `use_unique_file_name`. Use these with the ImageKit browser SDK to upload a frontend-compressed image directly to ImageKit. The API does not receive the image bytes. Credentials expire in fifteen minutes; request new ones for each upload.
- `GET /api/admin/imagekit/:area/files?skip=0&limit=30` lists images in that folder. `GET /api/admin/imagekit/:area/files/:fileId` gets details.
- `PATCH /api/admin/imagekit/:area/files/:fileId` updates `description` and/or `tags`. `DELETE /api/admin/imagekit/:area/files/:fileId` deletes an unused image.

After the direct upload completes, pass the ImageKit upload response `url` as `image_url` in the existing gallery, team member, board member, or product create/update request. Gallery creation requires `image_url`; the other three allow it to be omitted. The content records store only the URL. ImageKit list/details endpoints expose file IDs when you need to manage assets, and deletion is blocked while any of these records still uses the URL. Deleting a gallery item also deletes its ImageKit image when no other record uses it; external image URLs are left alone. Removing other content records does not automatically delete their ImageKit files. The original database-backed `/api/admin/upload` remains available for existing clients.

Team members use the same profile fields as board members. Admins manage them through `GET`, `POST`, `PUT /:id`, and `DELETE /:id` on `/api/admin/team_members`. `POST` requires a positive `display_order` integer; updates may change it. Each value is unique across all team members, including unpublished ones. Public and admin lists return members in ascending `display_order`; the public list includes only published members.

## Checks

```sh
npm run prisma:validate
npm run build
npm test
npm run lint
npm run test:e2e
```

With the API running and Postgres available, `npm run test:smoke` checks the public and admin HTTP routes and cleans up its temporary product, gallery, board member, team member, employee, and media records.
