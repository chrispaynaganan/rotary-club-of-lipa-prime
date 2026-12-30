# Rotary Club of Lipa Prime

The club website, built with Next.js and Tailwind CSS. Pushing to `main` publishes it on Vercel.

```bash
npm install
npm run dev
```

## Editing the content

All club details are in `src/data`, so pages don't need to change.

| To change | Edit |
| --- | --- |
| Meeting day, time, venue, address, email, social links, menus | `src/data/club.ts` |
| Officers, president's message, projects, news, calendar | `src/data/content.ts` |
| Photos | Add the file to `public/photos`, then list it in `photos` in `src/data/content.ts` |

A value of `null` means "not confirmed yet", and the site says so.

## Forms

Forms write the visitor's answers into an email to the club and open it in their own email app. Nothing is stored. To collect answers another way, change `submit` in `src/components/email-form.tsx`.

## Before launch

- [ ] Meeting day and the venue's street address
- [ ] Officer names and the president's message
- [ ] Title, date, and area of focus of the food service activity
- [ ] Social media links
- [ ] Permission from the people shown in the photos
- [ ] Set `isPreview` to `false` in `src/data/club.ts` so search engines can list the site
- [ ] Connect the club's own domain

## Using this for another club

Copy the repository, replace the logos and photos in `public`, then update the files in `src/data`. A few page paragraphs mention Lipa Prime or Lipa City: search `src/app` and `src/components` for "Lipa".
