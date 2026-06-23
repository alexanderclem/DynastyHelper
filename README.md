# Dynasty War Room

CFB recruiting and roster manager. Next.js (App Router) + Supabase auth and storage.
Each signed-in user gets their own save data, synced across devices.

## 1. Create a Supabase project

- Go to supabase.com, create a project.
- Open the SQL editor and run the contents of `schema.sql`.
- In Project Settings > API, copy the Project URL and the anon public key.

## 2. Configure auth redirect URLs

In Supabase > Authentication > URL Configuration:
- Site URL: your deployed URL (e.g. https://your-app.vercel.app) or http://localhost:3000 for local.
- Redirect URLs: add `<your-url>/auth/callback` for every environment you use
  (e.g. http://localhost:3000/auth/callback and https://your-app.vercel.app/auth/callback).

Email magic links work out of the box. To enable the "Continue with Google" button,
turn on the Google provider under Authentication > Providers and add your Google OAuth
credentials (otherwise just use the email link and you can delete the Google button).

## 3. Environment variables

Copy `.env.example` to `.env.local` and fill in:

    NEXT_PUBLIC_SUPABASE_URL=...
    NEXT_PUBLIC_SUPABASE_ANON_KEY=...

## 4. Run locally

    npm install
    npm run dev

Open http://localhost:3000. You'll be sent to /login, then into the app after sign-in.

## 5. Deploy to Vercel

- Push to a Git repo and import it in Vercel.
- Add the same two env vars in the Vercel project settings.
- Add your Vercel URL to the Supabase redirect URLs (step 2).

## Notes

- Save data lives in the `dynasties` table, one row per user per `slot`.
  `slot` is wired through the storage layer, so adding a multi-dynasty switcher later
  is just a matter of passing a different slot number.
- Row-level security ensures users can only read and write their own rows.
- All UI is inline-styled, so there is no Tailwind or CSS framework to configure.
