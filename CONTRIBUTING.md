# Contributing to Master Class 2026 (`master-journy`)

Thank you for helping with the Master Class 2026 website — the shared class site for the Master's in Computer Science at Mansoura University, live at https://master-journy.vercel.app.

There are two ways to contribute, and both matter:

1. **Course materials and content** — chapters, files, lecture updates, exam dates, external resources, and presentations, added directly through the website. No GitHub account or code needed.
2. **Code and documentation** — fixes and improvements to this repository (`salmahmed6/master-journy` — yes, that spelling is intentional; please keep it).

Please read the short section that matches what you want to do, plus [Ground rules for everyone](#ground-rules-for-everyone).

## Contents

- [Contributing materials and content](#contributing-materials-and-content)
- [Contributing code or documentation](#contributing-code-or-documentation)
- [Branch naming](#branch-naming)
- [Commit style](#commit-style)
- [Local checks before you open a pull request](#local-checks-before-you-open-a-pull-request)
- [Pull requests, review, and merging](#pull-requests-review-and-merging)
- [Reporting bugs and requesting changes](#reporting-bugs-and-requesting-changes)
- [Content guidelines](#content-guidelines)
- [Ground rules for everyone](#ground-rules-for-everyone)

## Contributing materials and content

You do not need to log in — open https://master-journy.vercel.app, go to the course page, and use the **Add** buttons:

- **Chapters first.** Materials live inside chapters. If the chapter does not exist yet, create it with **Add Chapter** (name plus a short description).
- **One file or a link:** use **Add Material** inside the chapter. This is also the right choice when the material needs a custom title or its own note.
- **Many files for one chapter:** use **Bulk Upload Materials**, enter your name, select or drag in the files (up to **100 per batch**), review the list, and publish. Each file name becomes the material title, so name files clearly first — for example `01 - Introduction.pdf`, `02 - Lecture Slides.pptx`, `03 - Solved Exercises.pdf`.
- **Doctors, books, lectures, exams, resources, presentations:** use the matching **Add** button in that section of the course page. Lecture updates need a date; exam dates appear automatically in the home-page Final Examinations Timeline.

Before publishing, please check:

- **Right course, right chapter.** There is no public edit or delete, so a mistake needs the administrator to remove it from the database.
- **No duplicates.** Use the course search first; if the material is already there, do not upload it again.
- **File rules:** up to **50 MB per file**; accepted types are PDF, PowerPoint (`.ppt`, `.pptx`), Word (`.doc`, `.docx`), Excel (`.xls`, `.xlsx`), images (`.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`), ZIP, and text (`.txt`). Bigger files (including videos): compress, split, or host externally and add a link instead. Links must start with `http://` or `https://`.
- **Keep the page open** until the upload reaches 100%, then open a file or two to verify. If a bulk upload reports some failures, only the failed files stay selected — fix and resubmit just those, not the whole batch.
- **Your name** is shown publicly with what you add and remembered in your browser. Use your real name so classmates know who to thank (or ask).

Do **not** add course materials to this GitHub repository — files belong in the website's storage, not in git. A pull request that adds PDFs or slides to the repo will be asked to move them to the website instead.

## Contributing code or documentation

### 1. Get the code

If you do not have write access to `salmahmed6/master-journy`, **fork** it on GitHub first, then clone your fork. If you do have write access, clone the repository directly. Either way, work on a branch — never commit directly to `dev` or `main`.

```bash
git clone https://github.com/<your-username>/master-journy.git
cd master-journy
git remote add upstream https://github.com/salmahmed6/master-journy.git
```

(With write access, clone `https://github.com/salmahmed6/master-journy.git` instead and skip the `upstream` remote.)

### 2. Set up locally

You need Node.js `>= 20.9.0` and npm.

```bash
npm install
cp .env.example .env.local   # then fill in your own Supabase values, or leave empty for demo mode
npm run dev                  # http://localhost:3000
```

The only environment variables are `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (names in `.env.example`; see the README's [Environment variables](README.md#environment-variables) section). For most UI work you can leave them empty and use **demonstration mode**, which stores test data in your browser only (1.5 MB file limit). If you need a real backend, create your **own** Supabase project and run `supabase/schema.sql` in it — never test against the class's live database, and never ask for or share the live project's keys or password.

### 3. Branch from `dev`

All work starts from the latest `dev`:

```bash
git fetch upstream            # or: git fetch origin, if you cloned the main repo
git switch dev
git pull
git switch -c feat/short-description
```

### 4. Make your change

- Keep the change focused: one fix or one feature per branch and pull request. Unrelated cleanups belong in their own PR.
- Match the existing style: TypeScript strict mode, the component and helper patterns already in `src/`, plain CSS in `src/app/globals.css`.
- If you change behavior that the README or this file describes (upload limits, file types, setup steps), update the docs in the same PR.
- Do not rename the repository, the `master-journy` spelling, courses, or storage names (`items` table, `materials` bucket) as a drive-by change — those are load-bearing for the live site.

### 5. Run the checks, commit, and open a pull request

Run the [local checks](#local-checks-before-you-open-a-pull-request), commit with a clear message, push your branch, and open a pull request **into `dev`** (not `main`). Details below.

## Branch naming

Use a short prefix plus a kebab-case description:

| Prefix | For | Example |
| --- | --- | --- |
| `feat/` | New feature | `feat/course-search-highlight` |
| `fix/` | Bug fix | `fix/bulk-upload-duplicate-retry` |
| `docs/` | Documentation only | `docs/readme-supabase-setup` |
| `chore/` | Tooling, dependencies, housekeeping | `chore/update-next` |
| `refactor/` | Code restructuring without behavior change | `refactor/extract-upload-form` |

## Commit style

Write short, imperative commit messages, optionally with a conventional-commit prefix. Explain *why* in the body when it is not obvious.

```text
feat: add search highlight on course pages
fix: keep failed bulk-upload files selected for retry
docs: document Supabase setup and branch workflow
```

Avoid messages like `update`, `fix stuff`, or `final version 2`. One logical change per commit is appreciated, but a small PR with one well-described commit is perfectly fine.

## Local checks before you open a pull request

Run these and make sure they pass:

```bash
npm run typecheck   # TypeScript, no emit
npm run build       # production build
```

Then start the site (`npm run dev`, or `npm run start` after a build) and manually check the pages and flows you touched — on a narrow/mobile width too, if you changed layout or CSS. If you touched upload or form logic, test it in demo mode at minimum, and say so in the PR.

> **About `npm run lint`:** the script exists in `package.json` but currently runs `next lint`, which was removed in Next.js 16, so it fails for everyone — this is a known issue, not something your change broke. There is no ESLint configuration in the repo yet. Please do not try to fix linting inside an unrelated PR; if you would like to set up ESLint properly, open an issue first so it can be its own change. Until then, `typecheck` + `build` + manual testing are the required checks, together with the Vercel preview deployment on the PR.

There is no automated test suite yet. If your change is in logic that begs for tests (validation, date handling, upload rules), mention in the PR how you verified it manually.

## Pull requests, review, and merging

The flow for every change is:

```text
feature branch  →  pull request into dev  →  review  →  merge to dev  →  release PR dev → main  →  production
```

- **Target `dev`, always.** Pull requests into `main` will be redirected. `main` only receives release pull requests from `dev`, opened by the maintainer.
- **Describe the change:** what it does, why, how you verified it (checks run, pages/flows tested, demo mode or your own Supabase), and screenshots for visible UI changes. Link the related issue if there is one (for example `Closes #12` — note that merging into `dev` does not auto-close issues the way merging into `main` does, so the maintainer may close it manually).
- **Check the Vercel preview deployment** linked on your PR and confirm the site works there.
- **Review:** the maintainer reviews every PR. Please respond to review comments with changes or a friendly explanation; push follow-up commits to the same branch rather than opening a new PR.
- **Merging:** the maintainer merges approved PRs into `dev`, and later opens the `dev` → `main` release PR that publishes to https://master-journy.vercel.app. Please do not merge your own PR, and do not push directly to `dev` or `main` even if you have write access.
- **Keep PRs small and current.** If `dev` has moved on, merge or rebase the latest `dev` into your branch and re-run the checks before asking for another review.
- A PR may be declined or asked to change direction — that is about keeping the class site simple and safe, not about you. When in doubt about a bigger idea, open an issue first to discuss it before writing code.

## Reporting bugs and requesting changes

Open a GitHub issue on `salmahmed6/master-journy`. There is no issue template yet, so please include:

**For a bug:**

- What you expected to happen, and what actually happened.
- Steps to reproduce (course, chapter, button, file type/size if relevant).
- Where you saw it: live site, a preview deployment, or local — and your browser/device.
- A screenshot or the exact error message, if there is one.
- For wrong or duplicate content on the site: the course, chapter, and exact title, so the administrator can find and remove it. (Content removal is done by the administrator in the Supabase dashboard; there is no public delete.)

**For a feature or change request:**

- The problem it solves for the class, and your suggested behavior.
- Anything you already know about scope (which course/pages it touches).

Please search existing issues first to avoid duplicates, and never include secrets, passwords, keys, or personal data in an issue.

## Content guidelines

These apply to materials added through the website and to any text in code or docs:

- **Accurate and relevant:** only course-related content, with correct titles, dates, and course/chapter placement. Verify exam dates and announcements against official university channels before publishing them as fact.
- **Clear titles:** say what the item is (`Chapter 3 — Solved Exercises`), not `file1` or `new upload`. Number files in a series so they sort sensibly.
- **Credit where due:** name the presenter on Friends' Journey items, the author/edition on books, and the source of anything you did not create.
- **Copyright and permission:** upload only your own work, class handouts, or material you are authorized to share. Prefer linking to the original source for books and articles. If you are unsure, ask the maintainer before uploading.
- **Privacy:** never upload personal data — ID numbers, phone numbers, private messages, grades, or photos of people without their consent. Everything on the site is publicly readable.
- **Respectful language:** titles, notes, and comments should be suitable for the whole class and the course doctors to read.

## Ground rules for everyone

- **No secrets, ever.** Never commit `.env.local`, API keys, passwords, or tokens; never paste them into issues, PRs, commits, or chat. The only key this site uses in the browser is the Supabase anon/public key, and even that should come from your own project for local work. The Supabase `service_role` key and database password must never appear anywhere in this project. If you accidentally commit a secret, tell the maintainer immediately so it can be rotated — do not just delete the commit and stay silent.
- **Protect the live data.** Do not test uploads, deletions, or schema changes against the class's live Supabase project. Use demo mode or your own Supabase project. Changes to `supabase/schema.sql` need extra care and discussion in an issue first, because the live table and bucket already contain the class's materials.
- **Be kind and constructive.** This is a class project built by classmates, for classmates. Review the work, not the person; assume good intent; explain suggestions; and thank people for contributing. Harassment, spam, and deliberate misuse of the public upload forms (junk records, inappropriate files) will be removed, and repeat misuse will be reported to the maintainer.
- **Ask when unsure.** A short question in an issue before a big change saves everyone time. No question about how to contribute is too small.

Thank you for helping Master Class 2026 learn together. 🎓
