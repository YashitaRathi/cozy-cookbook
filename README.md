# Cozy Cookbook

<img src="docs/sign-in.png" width="265" align="right" alt="Cozy Cookbook sign-in screen with cottage and wildflower artwork">

Cozy Cookbook is a full-stack web app for friends who share recipes and make them their own. Each cook can adapt a dish while keeping the original recipe, its author and earlier versions easy to find.

I built it around a question that comes up before dinner every day. **What can I cook with what I already have?** The app checks recipes against a personal pantry, shows how many ingredients are missing and turns a weekly menu into a shopping list. Checking off a purchase adds it to the pantry for next time.

## Read and share a recipe

Press Enter or Space on a recipe title to open the recipe. Tab moves separately to the favorite ribbon. In recipe details, use the left and right arrows to switch sections, or Home and End to jump to the first and last sections. Close the dialog with Escape.

For a shared recipe, choose **Recipe options → Copy recipe link**. Recipients must sign in. The link opens the latest shared version and stops working when the recipe becomes private or unavailable. Private notes stay with each cook.

## Import a recipe

Open **Write a recipe → Import recipe**. Choose one TXT, Markdown, DOCX or text-based PDF file (up to 10 MB and 15 PDF pages). Use **How to format your file** for a downloadable template. Put each ingredient and step on a separate line under **Ingredients** and **Steps**. Numbering steps helps keep wrapped instructions together.

The browser reads the file locally. Use **Check original text** to review the draft, especially quantities and the order of steps in multi-column PDFs. Select missing categories, check visibility and press **Save recipe** when ready. Images and scanned pages are not imported.

## Design

I wanted the app to feel like a cookbook passed between friends. Wildflower illustrations, hand-drawn icons and purple bookmark ribbons give it the character of a cottage recipe book. On a phone, the main navigation sits within thumb reach, and cooks can check off ingredients as they go.

## Features

- **Cook together.** Publish step-by-step recipes with photos, rate dishes, discover popular chefs and revisit earlier versions.
- **Choose who sees a recipe.** Select **Only me** to keep a recipe private, or share it with signed-in members. Filter by cuisine and mark optional ingredients to skip them in shopping lists.
- **Cook step by step.** Adjust servings, check off ingredients, set timers and resume the last step on the same device. Choose **Print** for a paper recipe or use your browser’s **Save as PDF** with the recipe title as the suggested filename.
- **Save for offline use.** Choose **Save offline** on a trusted device. Find saved copies under **My Recipe Shelf → Offline recipes**. Anyone using that browser offline can read them. Signing out clears saved copies. Making a shared recipe private cannot recall copies already saved or printed.
- **Personalize the cookbook.** Choose System, Light, Dark, Meadow or Candy under **My profile → Appearance**.
- **Plan a week.** Schedule meals, review their nutrition totals and keep a separate log of meals eaten.
- **Shop from the pantry.** Skip stocked ingredients, edit quantities and add checked groceries to the pantry.
- **Keep a personal shelf.** Organize favorites and collections, and keep private cooking notes alongside shared recipes.
- **Join the cookbook.** Sign up with an email address and password. Share recipes under a display name and keep your account email private.

<br clear="right">

## How it works

The browser uses vanilla JavaScript, CSS and SVG. A Node.js server serves the app and its same-origin API. The server stores accounts and recipes in a JSON file and keeps compressed photos separately. A single server process owns the files. Nodemailer delivers one-time codes over Gmail SMTP with TLS.

Each installation starts empty. Anyone can register, and every signed-in member can see shared recipes. Only the owner can edit or delete a recipe. Test fixtures stay out of the live cookbook.

## Explore the demo

Choose **Explore Demo** on the sign-in screen or share the site's `/demo` URL. No account is needed. Try cooking the pesto farfalle, shopping for the current week or checking off blueberries in the basket and finding them in the pantry.

The public page bundles nine [sample photos](demo/photos), fictional cooks, illustrative nutrition values, seven planned meals, a pantry, a shopping basket and collections. Sample edits, drafts, uploads and cooking progress stay in memory for this visit. Refresh or use **Reset** to start over. Offline storage and account recipe links are unavailable in the demo.

The static page excludes the login client and account API transport. It does not read the cookbook or set cookies. Its content security policy blocks network connections from the demo client. The normal sign-in flow and API permissions are unchanged. The existing Docker build includes this page without any additional environment variables.

## Local testing with a temporary account

With Node.js 22 or newer, run `npm ci` and then `npm run demo`. Open http://127.0.0.1:4175 in a private browser window and sign in with the temporary email and password printed in the terminal. A separate window keeps the session cookie apart from other local cookbooks on the same host.

The demo runs the usual app against a fresh temporary directory with email delivery disabled. Stop it with Ctrl+C to discard the demo data. The launcher refuses to run in production. Docker excludes the local account launcher. The build uses only sample recipe data and photos for the public demo.

## Local development

Use Node.js 22 or later with npm. Install dependencies with `npm ci`. Without Gmail credentials the local development server prints codes in its terminal. Production never prints codes.

1. Run `npm run dev` from the project directory.
2. Visit http://127.0.0.1:4174 and choose **Create account**.
3. Edit the source files. Stop the server with Ctrl+C and repeat step 1 to rebuild.
4. Run `npm test` to check the login flow and screen rendering.

The development server binds to loopback only. Sessions expire after 12 hours or 30 days with **Keep me signed in**.

Local data and password hashes live in the ignored `.portfolio-data/` folder. Back it up privately. Do not commit it or expose the development server to the internet.

## Signing in

Sign in with your email address and password. Email addresses are case-insensitive and used as login identifiers. New members verify their address with a six-digit email code. Existing members verify once at the next sign-in. Use **Forgot password?** with a verified address to set a new password and end all active sessions. Codes expire after ten minutes, five incorrect attempts or a server restart. Request another after one minute.

Existing username accounts can use **Already have a username? Link your email** with their previous sign-in name and password. This keeps their existing recipes, notes and collections. Back up the data volume before upgrading. The old server removes email fields at startup, so avoid running it on upgraded data.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/client/` | Browser features, HTML shell and styles. The build follows `features.json` for scripts and `styles.css` for stylesheet order. |
| `src/server/` | Account helpers, chef rankings and the cookbook API |
| `src/shared/groceries.js` | Ingredient matching and quantity handling shared by browser and server |
| `assets/` | Artwork, icons and locally served fonts |
| `server.js` | Node HTTP server and persistent file storage |
| `build.js` | Assembles the browser and server files in `dist/` |
| `tests/` | Account, migration and interface tests with isolated fixtures |

Use `npm run format` to format source and tests. Run `npm run format:check` and `npm test` before pushing. It builds the app, exercises the API in memory, checks the browser code and tests an account migration in a temporary directory. Keep generated files in `dist/` out of Git.

## Deploy with Coolify

1. Point a dedicated hostname at the Coolify proxy and allow HTTPS. Create a new Coolify application from this public repository on branch `main`. Use a fresh storage volume and a separate domain for each installation. Select Docker Compose and use `/compose.yaml`.
2. Assign the HTTPS domain to service `cozy-cookbook`, targeting internal port **4173**. Preserve the public Host header. Redirect HTTP to HTTPS. Keep the port private.
3. In Coolify set `APP_URL` to the exact external HTTPS origin, for example `https://recipes.example.com`, with no path or port 4173.
4. Enable Google 2-Step Verification and [create a Google app password](https://myaccount.google.com/apppasswords) for Cozy Cookbook. Use a dedicated sender account if possible. Recipients see its address. In Coolify, set production runtime variables `SMTP_USER` to the full Gmail address and `SMTP_PASS` to the 16-character app password. Disable build-time access for both. The server needs outbound TCP port 465 to smtp.gmail.com. Keep secrets out of Git, screenshots and build logs.
5. Deploy. Check that `/healthz` returns `ok` and the container is healthy. Register using **Create account**.
6. Confirm that a real recipe and photo survive a redeploy. Keep the same resource and volume. Back up the volume before changes and periodically test a restore.

The Compose volume `portfolio-data` stores `/data/book.json` and uploaded WebP or JPEG photos. Run one instance on one server, with no overlapping writers during deploys. If using Dockerfile mode instead, attach a persistent volume at `/data` writable by UID 1000 before deploying. A fresh volume starts empty. Never commit the volume contents, which include private data and password hashes. Keep a private backup before any migration.

Access to cookbook data requires an account. The app limits failed logins per email address in memory. Configure additional rate limiting at the proxy for internet access. Restrict access to Coolify and the backup storage.

## Assets

Font and Lucide license files are included. Custom line art is stored alongside the icon set.
