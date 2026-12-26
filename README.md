# Spots Map

Next.js App Router application using React, TypeScript, Tailwind CSS, and shadcn/ui.

## Development

Use Node.js 24.x and pnpm 12.9.1, as declared in `package.json`.
Commit `pnpm-lock.yaml` when dependencies change.

```sh
pnpm install --frozen-lockfile
```

Complete the environment setup below before starting the app:

```sh
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Routes live in `src/app`, shared
components in `src/components`, and custom CSS in `src/styles`. The `@/` alias
points to `src/` and is shared by TypeScript, Next.js, and Vitest.

Local development shows read-only sample skate spots on both maps by default.
Locations are approximate and ratings are illustrative. **Create spot** still
opens the admin form and saving requires a database connection. To see saved
spots on the map, set `NEXT_PUBLIC_MOCK_SPOTS=false` in `.env.local` and
restart the dev server. Production always uses the database.

## Routes

| Route                    | Purpose                                       |
| ------------------------ | --------------------------------------------- |
| `/`                      | Public explorer for published spots           |
| `/map`                   | Original landing page with sign-in and signup |
| `/admin`                 | Protected SpotsExplorer for managing spots    |
| `/admin/spots/new`       | Create a spot                                 |
| `/admin/spots/[id]/edit` | Edit a saved spot                             |
| `/spots/[slug]`          | Published spot detail page                    |

The public sidebar loads published spots for the visible area when the map
loads and after each pan or zoom. Starting a new movement cancels any pending
request. Zoom in if the area exceeds the API limits or the list is truncated.
On either map, click a published spot’s title or choose **View spot** in its
marker popup to open the public detail page in a new tab.
Sample spots open read-only details without a database connection. The public
page only shows published spots. Missing, draft and archived spots share the
same public 404 page.

The admin routes share one explorer layout. The spot list and the create and
edit wizards render in its sidebar alongside an interactive MapLibre GL map.
Click the rest of an admin card to select its marker.
The map opens over Kyiv at zoom 11 using the [OpenFreeMap](https://openfreemap.org/)
Dark style. No map API key is required.

### Spot location picking

Both public and admin maps accept an optional `locationPicker` with a coordinate
pair and an `onChange` callback. The public explorer defaults to browsing.
Pass a picker to `PublicSpotsExplorer` to enable picking and update its
`value` from `onChange`. Remove the picker to resume browsing.

#### Admin form coordinates

Formik owns the coordinate text. During the details step, the create and edit
forms supply the existing map with a `locationPicker` value and an `onChange`
callback. Each blank or invalid coordinate becomes `null` on the map. Manually
entered coordinates retain their precision. The callback accepts a valid pair
and updates both fields together to six decimal places.

Click or tap the map to place a pin, then drag it to refine the location.
The fields update when you release the pin. An empty form starts over Kyiv.
Opening a saved spot centers the map on its pin. On mobile, switch between
**Map** and **Form** to pick and review the coordinates. Ordinary spot markers
and popups return when you leave Details. If the map fails to load, both text
fields still work. City and address remain manual.

Local photo previews stay out of saved spot metadata.

### Public spot list API

`GET /api/spots` returns published spots without requiring sign-in.

```text
/api/spots?bbox=51,50,31,30&sport=skate&type=rail&difficulty=2&city=Kyiv
```

The required `bbox` uses inclusive `north,south,east,west` bounds. Each axis
can span up to 5 degrees. Bounds crossing the antimeridian are unsupported.
The optional `sport`, `type`, `difficulty`, and `city` filters work as in the
admin API below. The public API ignores `status`. The endpoint returns HTTP
400 if `bbox` is missing or a supported filter is invalid or repeated.

The response contains `{ data: markers, meta: { truncated } }`. At 500 markers,
`truncated` is true. Zoom in to request a smaller area. Each marker includes
the same public spot fields as the detail endpoint, including the description,
address, country and all four ratings. Images are available through the detail
endpoint. Creator IDs, publication status and timestamps stay private.
`thumbnailUrl` is null until public image delivery is available.

### Public spot detail API

`GET /api/spots/[slug]` returns `{ data: spot }` for a published spot. For
example, `/api/spots/demo-kyiv-skate-spot` looks up the published demo spot.
Missing, draft and archived spots all return the same HTTP 404 response.

The detail includes the description, location, sports, spot types, all four
ratings and an `images` array. Only uploaded, approved images with processing
status `not_required` or `ready` appear. Images are ordered by sort order,
then creation time, with ID as the tiebreaker. Each image contains `id`, `alt`,
`width` and `height`. Spots without eligible images return `images: []`.

### Admin spot list API

`GET /api/admin/spots` requires admin access. Without `bbox`, it returns all
matching records as `{ data: spots }`.

With `bbox`, it returns up to 500 full spot records as
`{ data: spots, meta: { truncated } }`. The database orders them by most recently
updated, then by ID. At 500 spots, `truncated` is true. Zoom in to narrow the results.

All filters are optional and combined with AND.

```text
/api/admin/spots?bbox=51,50,31,30&sport=skate&type=ledge&difficulty=3&city=Kyiv&status=draft
```

- `bbox` uses inclusive bounds in `north,south,east,west` order. North must be
  at least south, and east must be at least west.
- `sport` and `type` match a single supported value in the spot's corresponding array.
- `difficulty` matches a rating from 1 to 5. `city` matches the stored value
  exactly after trimming the query value.
- Omit `status` to include draft, published, and archived spots.

An invalid or repeated filter returns HTTP 400 to an authorized admin.

## Environment setup

Set these variables in the Vercel project's **Development** environment:

| Variable                            | Value                                    |
| ----------------------------------- | ---------------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk development publishable key        |
| `CLERK_SECRET_KEY`                  | Clerk development secret key             |
| `ADMIN_USER_ID`                     | Clerk user ID allowed to access `/admin` |
| `DATABASE_URL`                      | Development PostgreSQL connection URL    |

Get keys from Clerk's **API keys** page and the user ID from **Users**.
Sign in and link the Vercel project once:

```sh
pnpm exec vercel login
pnpm exec vercel link
pnpm dev
```

`pnpm dev` loads the linked project's Development variables. Without Vercel
access, put the variables in `.env.local` and run `pnpm exec next dev`.
Git ignores `.env*` except `.env.example`. Keep secrets out of tracked files.
Restart after changes.
Use Clerk production keys in Vercel's Production environment.

## Checks

Run `pnpm check` for formatting, ESLint, Stylelint, type checking, and tests.
It stops at the first failure and needs no Vercel login or database.

| Command                | Purpose                                                            |
| ---------------------- | ------------------------------------------------------------------ |
| `pnpm format:check`    | Check Prettier formatting and Tailwind class order                 |
| `pnpm lint`            | Check JavaScript and TypeScript with zero warnings allowed         |
| `pnpm lint:styles`     | Check CSS, including Tailwind directives                           |
| `pnpm lint:styles:fix` | Fix supported CSS lint issues                                      |
| `pnpm type-check`      | Generate Next.js route types and check TypeScript, including tests |
| `pnpm test`            | Run Vitest in watch mode                                           |
| `pnpm test:run`        | Run tests once and reject focused tests marked with `.only`        |

To enable the repository hooks in a clone, run `git config core.hooksPath .githooks`.
Pre-commit formats and lints staged files. Pre-push runs `pnpm type-check`
and `pnpm test:run`. CI runs the production build.

Run `pnpm audit --prod` separately to check production dependencies against
the registry's current advisories. Results can change without a lockfile change.

Vitest uses jsdom, React Testing Library, and jest-dom assertions. Tests are
`*.test.ts(x)` or `*.spec.ts(x)` files under `src`, `components`, or `lib`.
`vitest.setup.ts` registers matchers and cleans up rendered components after each
test. Import test functions from `vitest`; test globals are not enabled.

This setup covers utilities and synchronous React components. Async Server
Components need browser/end-to-end tests instead.

### Local Codex hooks

Open `/hooks` in the Codex CLI from this trusted checkout to review and trust
the project hooks. After an `apply_patch` edit, Prettier formats supported
files named in the patch using the project's ignore rules. It formats each
whole file, including any earlier edits in it. Shell commands do not trigger
automatic formatting.

At the start of a turn, Codex records names and content hashes of pending
code changes in `node_modules/.cache`. At the end it checks newly changed
scripts with ESLint and CSS under `src` with Stylelint. TypeScript edits,
deletions, and changes to `tsconfig.json`, `next.config.js`, or `package.json`
also run `pnpm type-check`. Successful checks are silent. Failures request
one correction pass. Full tests and builds stay in the Git and CI workflows.

## Production preview

```sh
pnpm build
pnpm start
```

`pnpm build` creates the production build in `.next/`. `pnpm start` runs the
Next.js production server on port 3000. Deploy to a host that supports a Next.js
runtime server, such as Vercel.

## Spot data and ratings

Spots have four independent admin assessments: `difficulty`, `access`, `runup`,
and `landing`. Each is an integer from 1 to 5, or `null` when unanswered. Higher
difficulty means harder; higher values for the other ratings mean better conditions.
Draft and archived spots may have unanswered ratings. Publishing requires all four,
enforced by API input validation and a PostgreSQL check constraint.

Supported sport/spot types and statuses live in `src/constants/spot.ts`; rating
values live in `src/constants/spot-ratings.ts`. Drizzle infers database row types;
Zod infers API input types from `src/features/spots/spot.schemas.ts`. Form values
keep coordinate strings and photo previews separately. The form produces camelCase
API input without server-owned IDs, creator IDs, timestamps, or photo data. The
admin create and edit pages persist metadata through the admin API. Image uploads
are tracked in Sprint 11.

### Upgrade the existing development database

The previously deployed difficulty enum cannot be converted directly by schema
push. Run the transactional upgrade once before pushing the updated schema:

```sh
pnpm db:upgrade-ratings
pnpm db:push
pnpm db:seed
pnpm db:verify
```

The upgrade maps `easy` to 2, `medium` to 3, `hard` to 4, and `unknown` to `null`.
New rating columns start as `null`. It refreshes ratings and taxonomy only for the
three known demo slugs, preserves spot IDs and image references, and rolls back if
any other published spot has missing ratings. No generated SQL migration files
are used. Subsequent schema changes continue to use `db:push`.

The seed upserts only its three demo slugs. Repeating it updates those demo records
without creating duplicates; it prints `ensured 3 demo spots` on every run.

`db:verify` checks demo fixtures and rating constraints using a transaction that
rolls back all test records. Run it after seeding the development database.
