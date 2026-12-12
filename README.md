# Master Class 2026 — `master-journy`

The official class website for **Master Class 2026**, the Master's in Computer Science class at **Mansoura University**.

The website is built with **Next.js** and is ready to deploy on **Vercel**. Course records and uploaded files are stored in **Supabase**, so classmates can add materials without logging in and every visitor can see the new items immediately.

## What the website includes

- Home page with the three current courses:
  - Computability
  - Intelligence
  - Algorithms
- Course counts for chapters, materials, and student presentations
- Final examinations timeline across all courses
- Latest six lecture and online-lecture updates
- A separate page for every course
- Doctors
- Books
- Chapters
- Individual material links and files
- **Bulk upload for many material files under one chapter**
- Lecture updates, online lecture links, and recordings
- Examination dates and past examination papers
- Friends' Journey student presentations
- Search inside each course
- Public submissions without login
- Remembered uploader name in the browser
- Upload progress and clear error messages
- Responsive design for phones and desktops
- Demonstration mode when Supabase is not configured

Computability includes these default records:

- Doctor: **Dr. Mohammed Abuelsoud**
- Book: **Cutland, “Computability: An Introduction to Recursive Function Theory”**

The doctors and books for Intelligence and Algorithms are empty by default and can be added from the website.

---

## Important: where everything is stored

There are three separate services:

1. **GitHub** stores the website code.
2. **Vercel** hosts the Next.js website.
3. **Supabase** stores the database records and uploaded material files.

Do **not** upload the course materials into the GitHub repository. Upload them through the deployed website so that they are stored in the Supabase `materials` bucket and appear immediately for all visitors.

---

## 1. Create and configure Supabase

### Create the project

1. Go to [Supabase](https://supabase.com/).
2. Sign in.
3. Select **New project**.
4. Enter a project name, for example `master-journy`.
5. Create a strong database password and save it securely.
6. Choose the region closest to Egypt/Europe.
7. Wait until the project finishes preparing.

### Create the table, bucket, and policies

1. Open the Supabase project.
2. Open **SQL Editor**.
3. Select **New query**.
4. Open [`supabase/schema.sql`](supabase/schema.sql) from this repository.
5. Copy the complete SQL.
6. Paste it into the Supabase SQL Editor.
7. Select **Run**.

The SQL creates:

- One table named `items`
- One public storage bucket named `materials`
- Public `select` and `insert` policies for `items`
- Public `select` and `insert` policies for files in the `materials` bucket

There are no public update or delete policies. Items are removed by the administrator from the Supabase dashboard.

### Copy the Supabase keys

In Supabase:

1. Open **Project Settings**.
2. Open **API**.
3. Copy the **Project URL**.
4. Copy the **anon/public key**.

Use these values in Vercel:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
```

> Never use the Supabase `service_role` key in this website or in Vercel's public environment variables. Only the anon/public key belongs here.

---

## 2. Deploy on Vercel for free

1. Go to [Vercel](https://vercel.com/).
2. Sign in with GitHub.
3. Select **Add New → Project**.
4. Import the GitHub repository:

   ```text
   salmahmed6/master-journy
   ```

5. Keep the framework preset as **Next.js**.
6. Keep the root directory as `./`.
7. Do not change the build command. Vercel will use:

   ```bash
   npm run build
   ```

8. Open **Environment Variables**.
9. Add:

   ```text
   NEXT_PUBLIC_SUPABASE_URL
   ```

   with the Supabase Project URL as its value.

10. Add:

    ```text
    NEXT_PUBLIC_SUPABASE_ANON_KEY
    ```

    with the Supabase anon/public key as its value.

11. Apply both variables to **Production**, **Preview**, and **Development**.
12. Select **Deploy**.
13. Wait for the deployment to finish.
14. Open the production URL provided by Vercel.

If the environment variables are added or changed after deployment, redeploy the project:

1. Open the Vercel project.
2. Open **Deployments**.
3. Open the latest deployment menu.
4. Select **Redeploy**.

### Demonstration mode warning

If the two Supabase environment variables are missing or incomplete, the website runs in demonstration mode.

In demonstration mode:

- Data is stored only in the current browser.
- Other visitors cannot see the uploaded materials.
- Files are limited to 1.5 MB each.
- Clearing browser data may remove the demonstration records.

Therefore, configure Supabase before uploading the real class materials.

---

## 3. Upload all the course materials

### Recommended preparation

Organize the files on your computer by course and chapter before uploading. For example:

```text
Computability/
  Chapter 1/
    01 - Introduction.pdf
    02 - Lecture Slides.pptx
    03 - Exercises.pdf
  Chapter 2/
    01 - Recursive Functions.pdf
    02 - Examples.pdf

Intelligence/
  Chapter 1/
    01 - Introduction.pdf

Algorithms/
  Chapter 1/
    01 - Complexity Analysis.pdf
```

Clear, numbered file names are recommended because bulk upload uses each file name as the material title.

Good examples:

```text
01 - Introduction.pdf
02 - Lecture 1 Slides.pptx
03 - Chapter Summary.pdf
04 - Solved Exercises.pdf
```

### Create the chapters first

For every course:

1. Open the deployed website.
2. Open the course page.
3. Go to **Chapters and Materials**.
4. Select **Add Chapter**.
5. Enter the chapter name.
6. Enter a short chapter description.
7. Select **Publish Chapter**.
8. Repeat for every chapter.

### Bulk-upload a complete chapter

1. Open the course page.
2. Find the correct chapter.
3. Select **Bulk Upload Materials**.
4. Enter your name as the uploader.
5. Select all files for that chapter, or drag and drop them into the upload box.
6. Review the selected file list.
7. Remove any incorrect file before publishing.
8. Add an optional common note if it applies to all files.
9. Select **Publish Material Files**.
10. Keep the page open until the progress reaches 100%.
11. Review the success/failure list.
12. Refresh the course page and open a few files to verify them.

Bulk upload supports up to **100 files per batch**. For more than 100 files, divide them into batches by chapter or topic.

### Upload one material or a link

Use **Add Material** inside a chapter when:

- There is only one file.
- The material is an external link.
- The material needs a custom title different from the file name.
- The material needs its own special note.

### Accepted file types

The website accepts:

- PDF
- PowerPoint: `.ppt`, `.pptx`
- Word: `.doc`, `.docx`
- Excel: `.xls`, `.xlsx`
- Images: `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`
- ZIP: `.zip`
- Text: `.txt`

The website limit is **50 MB per file** when Supabase is configured.

If a file is larger than 50 MB:

1. Compress it.
2. Divide it into smaller parts.
3. Export it at a smaller size or lower image quality.
4. Upload it to an approved external storage service and add it as a link.

Also check the storage limits of the selected Supabase plan. The free plan has overall database, storage, and bandwidth limits, so very large collections may eventually require compression, external links, or a paid plan.

---

## 4. Add the remaining course information

### Doctors

1. Open the course.
2. Go to **Doctors**.
3. Select **Add Doctor**.
4. Enter the doctor's name and optional academic information.
5. Publish.

### Books

1. Open the course.
2. Go to **Books**.
3. Select **Add Book**.
4. Enter the title.
5. Optionally add a link or upload a file.
6. Publish.

### Lectures and online lectures

1. Open the course.
2. Go to **Lectures and Online Lectures**.
3. Select **Add Lecture Update**.
4. Enter the title, date, and your name.
5. Optionally add the online lecture link, recording link, or file.
6. Publish.

The six most recent lecture updates automatically appear on the home page.

### Examinations and past papers

1. Open the course.
2. Go to **Exams and Past Examination Papers**.
3. Select **Add Examination Information**.
4. Enter the examination title.
5. Add the date when it is known.
6. Optionally add a past paper link or file.
7. Publish.

Upcoming dated examinations automatically appear in the home-page final examinations timeline with the number of days remaining. Past examinations are hidden from the timeline but remain available on the course page.

### Friends' Journey presentations

1. Open the course.
2. Go to **Friends' Journey**.
3. Select **Add Presentation**.
4. Enter the presentation title and presenter's name.
5. Add the presentation link or upload the file.
6. Publish.

---

## 5. Remove an item as administrator

There is intentionally no public delete button.

To remove a database record:

1. Open the Supabase project.
2. Open **Table Editor**.
3. Open the `items` table.
4. Find the record.
5. Delete the row.

To remove an uploaded file:

1. Open **Storage** in Supabase.
2. Open the `materials` bucket.
3. Find the file under its course/type folder.
4. Delete the file.

When removing an uploaded material completely, delete both its `items` row and its storage file.

---

## Run locally

Install dependencies:

```bash
npm install
```

Create `.env.local` from `.env.example`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Start the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

Verify the production build:

```bash
npm run typecheck
npm run build
```

---

## Data model

The website uses one Supabase table:

```sql
create table items(id uuid primary key default gen_random_uuid(), created_at timestamptz default now(), course text, type text, parent text, title text, url text, note text, author text, date text);
```

Allowed `type` values:

```text
chapter
material
book
doctor
lecture
exam
friend
```

Allowed `course` values:

```text
computability
intelligence
algorithms
```

For a material, `parent` contains the ID of its chapter.

Uploaded files are stored in the public Supabase Storage bucket named `materials`, and the public file URL is saved in the `url` column.

---

## Security note

This website intentionally allows public submissions without login, as requested for the class. That means anyone who knows the website address can add records and upload permitted files.

To reduce misuse:

- Share the website primarily with the class.
- Review new submissions regularly.
- Remove inappropriate records and files from Supabase.
- Never expose the Supabase `service_role` key.
- Do not upload private, sensitive, or copyrighted material unless it is authorized for class sharing.
