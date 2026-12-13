# Master Class 2026 — `master-journy`

The official class website for **Master Class 2026**, the Master's in Computer Science class at **Mansoura University**. It brings the semester's course materials, lecture updates, examination dates, external resources, and classmates' presentations together in one organized place.

- **Live website:** https://master-journy.vercel.app
- **Repository:** [`salmahmed6/master-journy`](https://github.com/salmahmed6/master-journy) — note the exact spelling: `master-journy` (not "journey"). Please keep it as-is in links, folder names, and commands.
- **Contributing:** see [CONTRIBUTING.md](CONTRIBUTING.md) — classmates and friends are welcome to help with both materials and code.

Anyone can browse and contribute **without logging in**: open a course page, add a chapter, material, lecture update, exam date, external resource, or presentation, and it appears for every visitor immediately. There is no public edit or delete button; the administrator removes items through the Supabase dashboard (see [Admin moderation](#admin-moderation-removing-items)).

## Contents

- [Features](#features)
- [Courses](#courses)
- [How content is organized](#how-content-is-organized)
- [Upload rules](#upload-rules)
- [Where everything is stored](#where-everything-is-stored)
- [Technology](#technology)
- [Run locally](#run-locally)
- [Environment variables](#environment-variables)
- [Supabase setup](#supabase-setup)
- [Deploy on Cloudflare Pages](#deploy-on-cloudflare-pages)
- [Deploy on Vercel](#deploy-on-vercel)
- [Branch workflow](#branch-workflow)
- [Admin moderation: removing items](#admin-moderation-removing-items)
- [Security and privacy](#security-and-privacy)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)

## Features

- Home page with this semester's three courses and per-course counts of chapters, materials, and student presentations.
- **Final Examinations Timeline** — upcoming dated exams across all courses, sorted by date with days remaining. Past exams leave the timeline but stay on their course page.
- **Latest Lectures** — the six most recent lecture updates across all courses.
- A dedicated page per course (`/courses/computability`, `/courses/intelligence`, `/courses/algorithms`) with sections for:
  - **Doctors** — course doctors and optional academic notes.
  - **Books** — prescribed books, with an optional link or uploaded file.
  - **Chapters and Materials** — materials (files or links) organized under chapters.
  - **Lectures** — offline lecture files and lecture updates; online lecture links and recordings may also be added when available.
  - **Resources** — external references such as video playlists and websites.
  - **Exams and Past Examination Papers** — exam dates, venues/notes, and past papers.
  - **Friends' Journey** — presentations shared by classmates.
- **Bulk upload** — publish many material files under one chapter in a single batch (up to 100 files), with drag-and-drop, per-file progress, and a success/failure report.
- **Public submissions without login** — no account or password needed to add content.
- Uploader name remembered in the browser, so it does not need re-typing on every submission.
- Search inside each course (matches titles, notes, authors, and dates).
- Upload progress indicators and clear, friendly error messages.
- Responsive design for phones and desktops.
- **Demonstration mode** when Supabase is not configured, so the site can be tried locally with browser-only data (see [Troubleshooting](#troubleshooting)).

## Courses

| Course | Page | Notes |
| --- | --- | --- |
| Computability | `/courses/computability` | Doctor: **Dr. Mohammed Abuelsoud**. Book: Cutland, *Computability: An Introduction to Recursive Function Theory*. These two records are built into the code as defaults. |
| Intelligence | `/courses/intelligence` | Doctor and book can be added from the website. |
| Algorithms | `/courses/algorithms` | Doctor and book can be added from the website. |

## How content is organized

Every record belongs to one course and one type:

| Type | Meaning | Required fields on the form |
| --- | --- | --- |
| `doctor` | Course doctor | Name |
| `book` | Prescribed book | Title (link or file optional) |
| `chapter` | Chapter that groups materials | Chapter name and description |
| `material` | A file or link inside a chapter | Title, uploader's name, and a file or link |
| `lecture` | Lecture / online-lecture update | Title, posted-by name, and date (link/recording/file optional) |
| `exam` | Examination info or past paper | Title (date and link/file optional) |
| `resource` | External resource | Title and a link or file |
| `friend` | Classmate's presentation (Friends' Journey) | Title, presenter's name, and a link or file |

Materials always live **inside a chapter**, so create the chapter first, then add materials to it — either one at a time with **Add Material** (best for links or custom titles) or many at once with **Bulk Upload Materials** (best for a chapter's files; each file name becomes the material title, so clear numbered names like `01 - Introduction.pdf` work best).

## Upload rules

- **No login required.** Enter your name as the uploader where asked; it is shown publicly with the item and remembered in your browser.
- **File size:** up to **50 MB per file** on the live site. In demonstration mode (no Supabase configured) the limit is **1.5 MB per file**, because demo files are stored inside the browser.
- **Bulk upload:** up to **100 files per batch**, all under one chapter, with one uploader name and an optional shared note. Files that fail stay selected so you can fix and retry only those.
- **Accepted file types:** PDF; PowerPoint (`.ppt`, `.pptx`); Word (`.doc`, `.docx`); Excel (`.xls`, `.xlsx`); images (`.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`); ZIP (`.zip`); and text (`.txt`). Empty files are rejected.
- **Links** must start with `http://` or `https://` (a leading `www.` is accepted and upgraded to `https://`) and be at most 2,048 characters.
- For a file larger than 50 MB: compress it, split it into parts, export it at a smaller size, or host it on an approved external service and add it as a link instead.
- Only upload material you are allowed to share with the class. Do not upload private, sensitive, or copyrighted content without authorization (see [Security and privacy](#security-and-privacy)).
- Search the course first to avoid duplicates, and check you picked the right course and chapter — there is no public edit/delete, so mistakes need the administrator.

## Where everything is stored

Three separate services, each with one job:

1. **GitHub** (`salmahmed6/master-journy`) stores the website **code**.
2. **Vercel** currently hosts the Next.js website at https://master-journy.vercel.app. The project is also prepared for **Cloudflare Pages** as a static export.
3. **Supabase** stores the **content**: one database table named `items` for records, and one public storage bucket named `materials` for uploaded files.

> Do **not** commit course materials to the GitHub repository. Upload them through the live website so they land in the Supabase `materials` bucket and appear for everyone immediately.

## Technology

- [Next.js](https://nextjs.org/) 16 (App Router) with [React](https://react.dev/) 19 and [TypeScript](https://www.typescriptlang.org/) (strict mode).
- Plain CSS in `src/app/globals.css` — no CSS framework.
- [Supabase](https://supabase.com/) for data and file storage, called directly over its REST and Storage HTTP APIs from the browser (no Supabase client library is bundled).
- [Vercel](https://vercel.com/) for the current live hosting, with [Cloudflare Pages](https://pages.cloudflare.com/) prepared as an alternative static host.
- Node.js `>= 20.9.0` (see `engines` in `package.json`).

Project layout:

```text
src/
  app/
    page.tsx                    Home page
    courses/[course]/page.tsx   Per-course page
    layout.tsx                  Root layout and site metadata
    globals.css                 All styles
    icon.svg                    Site icon
  components/
    ClassWebsite.tsx            The whole class-website UI
  lib/
    site-data.ts                Courses, item types, default records, helpers
    storage.ts                  Supabase REST/Storage calls, demo mode, upload rules
supabase/
  schema.sql                    Table, bucket, and public policies (run once)
.env.example                    Environment variable names (no values)
```

## Run locally

Prerequisites: Node.js `>= 20.9.0` and npm.

```bash
git clone https://github.com/salmahmed6/master-journy.git
cd master-journy
npm install
```

Create a local environment file from the example and fill in your own Supabase values (see [Environment variables](#environment-variables)):

```bash
cp .env.example .env.local
```

Then start the development server:

```bash
npm run dev
```

Open http://localhost:3000.

You can skip the environment file entirely to try **demonstration mode**: the site runs with sample defaults and stores anything you add in your own browser only (1.5 MB file limit; nothing is shared with other visitors).

Other scripts from `package.json`:

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload (`next dev`) |
| `npm run build` | Production static export (`next build`, output in `out/`) |
| `npm run start` | Serve the production build (`next start`) |
| `npm run typecheck` | TypeScript check without emitting files (`tsc --noEmit`) |
| `npm run lint` | Currently broken — see the note below |

> **Known issue:** the `lint` script runs `next lint`, which no longer exists in Next.js 16, so `npm run lint` fails with an unknown-command error. There is no ESLint configuration in the repo yet. Until that is fixed in a separate change, rely on `npm run typecheck` and `npm run build` as the local checks (see [CONTRIBUTING.md](CONTRIBUTING.md)).

## Environment variables

The site needs exactly two variables. Names only are shown here — never commit real values to the repository.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase **anon/public** key |

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Notes:

- `.env.example` in the repo lists these names with empty values; copy it to `.env.local` for local development. `.env.local` is git-ignored — keep it that way.
- Both variables must be set. If either is missing, the site falls back to demonstration mode; if exactly one is set, the site reports the configuration as incomplete and still runs in demo mode.
- Because the names start with `NEXT_PUBLIC_`, the values are embedded into the browser bundle at build time. That is expected for the Supabase anon key: it is a public key, and safety comes from the row-level-security policies, not from hiding it. After changing these variables anywhere (locally, on Cloudflare, or on Vercel), restart/redeploy so the new values are picked up.
- **Never** use the Supabase `service_role` key in this website, in Cloudflare or Vercel environment variables, or anywhere in the repo. It bypasses row-level security and must stay secret.

## Supabase setup

You only need this if you are setting up a fresh copy of the site (the live site is already configured).

1. Create a project at [supabase.com](https://supabase.com/) (for example named `master-journy`), set a strong database password, save it somewhere safe, and pick a region close to Egypt/Europe.
2. In the project, open **SQL Editor → New query**.
3. Copy the complete contents of [`supabase/schema.sql`](supabase/schema.sql) from this repository, paste it in, and select **Run**.
4. Verify in the dashboard: **Table Editor** shows an `items` table, and **Storage** shows a public bucket named `materials`.
5. Copy the project URL and anon/public key from **Project Settings → API** into your `.env.local` (local) and the hosting provider environment variables (deployed). Names only — see [Environment variables](#environment-variables).

What `schema.sql` creates:

- The `items` table: `id`, `created_at`, `course`, `type`, `parent`, `title`, `url`, `note`, `author`, `date`. For a material, `parent` holds its chapter's `id`; for an uploaded file, `url` holds the file's public URL. Allowed `course` values are `computability`, `intelligence`, `algorithms`; allowed `type` values are listed in [How content is organized](#how-content-is-organized). These are conventions enforced by the website's forms — the table itself has no check constraints.
- Row-level security enabled on `items`, with public `select` and `insert` policies for the `anon` and `authenticated` roles. There are deliberately **no** public `update` or `delete` policies.
- The public `materials` storage bucket with a 50 MB per-file size limit enforced by storage itself (matching the website's upload rule), plus public `select` (read) and `insert` (upload) policies for objects in that bucket. Uploaded files are stored under `<course>/<type>/…` paths.

The script is safe to re-run against the same project (it creates the table only if missing and replaces its own policies), which is useful if a setup step was missed. Even so, never drop the live `items` table or `materials` bucket to "start over" — that would delete the class's records and files.

Also keep the Supabase plan's overall database, storage, and bandwidth limits in mind: the website allows 50 MB per file, but a free plan's total storage fills up long before that becomes the binding limit. Compress large files and prefer links for very large collections.

## Deploy on Cloudflare Pages

The project is configured as a static Next.js export for Cloudflare Pages. `npm run build` writes the deployable website to `out/`, including pre-generated pages for all three courses. Supabase remains responsible for records, uploaded files, and public submissions from the browser.

To connect Cloudflare Pages to GitHub:

1. In Cloudflare, open **Workers & Pages → Create → Pages → Import an existing Git repository**.
2. Select `salmahmed6/master-journy`.
3. Use these build settings:
   - **Production branch:** `main`
   - **Framework preset:** `Next.js (Static HTML Export)` (or `None`)
   - **Build command:** `npm run build`
   - **Build output directory:** `out`
   - **Root directory:** leave empty / repository root
4. Add these environment variables for **Production** and **Preview**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NODE_VERSION` = `22`
5. Deploy and test the generated `*.pages.dev` address before sharing it as the main website address.

Keep the Vercel deployment available until the Cloudflare deployment has been checked, including course pages, existing materials, and a test submission/upload. Environment-variable changes require a new Cloudflare deployment because `NEXT_PUBLIC_` values are embedded during the build.

## Deploy on Vercel

The live site is already deployed at https://master-journy.vercel.app. For a fresh deployment:

1. Sign in to [Vercel](https://vercel.com/) with GitHub and choose **Add New → Project**.
2. Import `salmahmed6/master-journy`.
3. Keep the framework preset as **Next.js**, the root directory as `./`, and the default build command (`npm run build`).
4. Add both environment variables — `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` — with your Supabase values, applied to **Production**, **Preview**, and **Development**.
5. Select **Deploy** and open the production URL when it finishes.

Day to day, deployments follow the [branch workflow](#branch-workflow): pull requests get preview deployments to check before merging, merges to `dev` update the shared preview, and the release merge from `dev` to `main` publishes to production. If you change environment variables after deploying, redeploy (**Deployments → ⋯ → Redeploy**) — `NEXT_PUBLIC_` values are baked in at build time, so an old deployment keeps using the old values.

## Branch workflow

Code changes never go straight to production. The flow is:

```text
feature branch  →  pull request  →  dev  →  release pull request  →  main  →  production
```

1. Branch off `dev` with a descriptive name (for example `feat/course-search` or `fix/bulk-upload-progress`).
2. Open a pull request **into `dev`** and get it reviewed; check the Vercel preview deployment on the PR.
3. After review, the maintainer merges the PR into `dev`.
4. When `dev` is ready to release, the maintainer opens a release pull request from `dev` into `main`; merging it deploys to production at https://master-journy.vercel.app.

Please do not push directly to `dev` or `main`, and do not merge your own pull request. Full details — fork instructions, branch naming, commit style, and checks — are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Admin moderation: removing items

There is intentionally no public delete button, and the database policies allow the public only to read and add. Removal is an administrator task in the Supabase dashboard:

**Remove a record** (doctor, book, chapter, material entry, lecture, exam, resource, presentation):

1. Open the Supabase project → **Table Editor** → `items`.
2. Find the row (filter by `course`, `type`, or `title`) and delete it.

**Remove an uploaded file:**

1. Open **Storage** → `materials` bucket.
2. Find the file under its `<course>/<type>/` folder and delete it.

To remove an uploaded material completely, delete **both** its `items` row and its storage file; deleting only one leaves either a broken link on the site or an orphaned file in storage. The same applies when a chapter is removed — its materials keep pointing at the missing chapter, so delete or re-home them too.

Two exceptions: the default Computability doctor and book are defined in code (`DEFAULT_ITEMS` in `src/lib/site-data.ts`), not in the database, so they cannot be removed from the dashboard — changing them means a code change through the normal pull-request flow.

If you spot something wrong on the site and are not the administrator, please report it (see [CONTRIBUTING.md](CONTRIBUTING.md#reporting-bugs-and-requesting-changes)) instead of re-uploading a corrected duplicate.

## Security and privacy

This site is deliberately open so classmates can contribute without accounts. That openness has consequences everyone should understand:

- **Anyone who knows the address can add content.** The public policies let any visitor insert records and upload permitted files. Share the link primarily with the class, review new submissions regularly, and remove misuse promptly via the dashboard.
- **Uploader names are self-declared.** There is no login, so a name shown with an item is whatever the submitter typed — it is not verified identity. The name is also remembered in that browser's local storage.
- **Everything published is public.** Records, uploaded files (the `materials` bucket is public), and links are readable by anyone with the URL. Never upload personal data, private documents, passwords, or anything you would not want publicly accessible.
- **Copyright:** only share material you are authorized to share with the class (your own work, class handouts, or openly licensed resources). When in doubt, link to the source instead of uploading a copy, and ask the maintainer.
- **Keys:** the anon/public key is safe to expose in the browser — row-level security is what protects the data. The `service_role` key and the database password are secrets: never put them in the repo, in Vercel's public variables, in issues, or in chat.
- **Link safety:** the website only renders `http://`/`https://` links (plus demo-mode file data), but it cannot vouch for where a submitted link leads. Check unfamiliar links before opening or resharing them, and report suspicious ones for removal.
- **Official announcements** (exam dates, schedule changes) should always be verified through Mansoura University's official channels; this site is a class collaboration tool, not an official university source.

## Troubleshooting

### The site shows a "Demonstration Mode" banner / my uploads are not visible to classmates

The Supabase environment variables are missing or incomplete in that deployment, so data is being stored only in your browser (with the 1.5 MB file limit). Fix: set **both** `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (locally in `.env.local`, or in Vercel's project settings) and restart/redeploy. Demo data does not transfer — re-upload anything real after configuring Supabase. If only one variable is set, the banner says the configuration is incomplete; that is the same fix.

### Records fail to load on the live site

Check, in order: the two environment variables are set on Vercel and the site was redeployed after setting them; `supabase/schema.sql` was run in that Supabase project (the `items` table and its public read policy exist); and the Supabase project itself is up. A wrong project URL or anon key produces the same symptom.

### A file will not upload

- **Too large:** over 50 MB live (or 1.5 MB in demo mode). Compress, split, or add it as an external link.
- **Wrong type:** only the extensions listed in [Upload rules](#upload-rules) are accepted — for example, video files (`.mp4`) and archives other than `.zip` are rejected; host those externally and link them.
- **Empty file:** zero-byte files are rejected.
- **Connection/timeout:** keep the page open until progress reaches 100%, especially on slow connections; large files can take minutes.
- **Storage full / plan limits:** if uploads start failing for everyone, the Supabase plan's storage or bandwidth allowance may be exhausted — tell the maintainer rather than retrying repeatedly.

### Bulk upload finished with some failures

That is expected behavior, not data loss: the report lists each file's result, successful files are already published, and failed files stay selected so you can fix the cause (usually size or type) and resubmit only those. Do not re-select the whole batch, or the successful files will be duplicated.

### I uploaded to the wrong course/chapter, or made a duplicate or typo

There is no public edit or delete. Note the course, chapter, and exact title, and ask the administrator to remove it from the Supabase dashboard (see [Admin moderation](#admin-moderation-removing-items)), then upload the corrected version.

### A material link is broken

The record may point to a storage file that was deleted, or an external link that moved. Report the course, chapter, and title so the administrator can remove or replace it. If a file upload succeeded but saving its record failed, the file can also exist in storage without appearing on the site — the administrator can clean that up in the `materials` bucket.

### Local development problems

- **`npm run lint` fails:** known issue — `next lint` was removed in Next.js 16 and there is no ESLint setup yet. Use `npm run typecheck` and `npm run build` instead; do not "fix" this inside an unrelated pull request.
- **Changed `.env.local` but nothing changed:** restart `npm run dev`; environment variables are read at startup/build time.
- **Node version errors:** use Node.js `>= 20.9.0`.
- **Demo data looks stale or full:** demo records live in browser local storage; clearing site data for `localhost:3000` resets them.

## Contributing

Classmates and friends are warmly invited to help — by adding course materials through the website, reporting problems, or contributing code. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first: it covers the branch and pull-request flow (feature branch → PR → `dev` → release → `main`), local checks, content guidelines, and the no-secrets rule.
