# Rotary Club of Lipa Prime

The club website, built with Next.js and Tailwind CSS. Pushing to `main` publishes it on Vercel.

- `/` is the public website.
- `/member-login` is where members sign in to read minutes and update their details.
- `/admin` (or `/dev`) is where owners and editors manage everything.
- `/admin/editor?page=/our-club` opens a page on a full-screen canvas. Every page, story and project is a list of sections that can be typed into, moved, styled, added or hidden. Changes are kept as a draft until someone presses Publish, and `/preview/our-club` shows the draft to people who manage the site.
- Colors, fonts and the logo can't be changed in the editor, so pages stay within Rotary's branding.

## First-time setup

1. In Vercel, open the project, then **Storage**. Create a Neon or Supabase Postgres database in Washington, D.C. (`iad1`) and connect it. This adds `DATABASE_URL` or `POSTGRES_URL`.
2. In **Settings, Environment Variables**, add `SETUP_CODE`: a private code of at least 12 characters.
3. Redeploy, then open `/admin` and create the owner account.

The site creates its own tables, in a schema called `club`. Until a database is connected, the public site works with its starting content and sign-in stays closed. `SETUP_CODE` stops working once the first owner exists, and can then be deleted.

## What each person can do

Owners can do everything, including managing people. Everyone else gets "no access", "can view" or "can edit" for website content, the calendar and minutes, and "no access" or "can view" for insights. Someone with no access is a member: they can sign in, read minutes, and edit their own details.

New people get a private link to choose their own password. It works once and expires in 7 days. Use **New sign-in link** when someone forgets their password.

## How it is organized

| Folder | What it holds |
| --- | --- |
| `src/content/sections.ts` | The kinds of sections, what each one can change, the checks on saved pages, and the original pages |
| `src/components/sections.tsx` | Draws every section, on the website and on the canvas |
| `src/components/editor` | The full-screen editor |
| `src/content/defaults.ts` | Starting content, and the lists and settings edited as forms in `/admin` |
| `src/app/(site)` | Public pages |
| `src/app/admin` | Admin screens |
| `src/server` | Database, sign-in, permissions, saving, and insights |

Content saved in `/admin` replaces the starting content, so change text there and not in the code.

## Working on it

```bash
npm install
npm run dev
```

To try the admin area on your computer, put `DATABASE_URL` and `SETUP_CODE` in `.env.local`. Use a separate database from the live one.

## Forms

Forms write the visitor's answers into an email to the club and open it in their own email app. Nothing is stored. To collect answers another way, change `submit` in `src/components/email-form.tsx`.

## Privacy

Visits are counted without cookies or stored IP addresses, and are deleted after 13 months. If you change what is collected, update the privacy policy in `/admin`, under **Pages**.

## Using this for another club

Copy the repository, replace the logos and photos in `public`, and update `src/content/defaults.ts`. Give each club its own database. Then search `src` for "Lipa", since a few lines mention the club or city directly.
