# Cozy Cookbook

<img src="docs/sign-in.png" width="265" align="right" alt="Cozy Cookbook sign-in screen with cottage and wildflower artwork">

Cozy Cookbook is a full-stack web app for friends who share recipes and make them their own. Each cook can adapt a dish while keeping the original recipe, its author and earlier versions easy to find.

I built it around a question that comes up before dinner every day. **What can I cook with what I already have?** The app checks recipes against a personal pantry, shows how many ingredients are missing and turns a weekly menu into a shopping list. Checking off a purchase adds it to the pantry for next time.

## Design

I wanted the app to feel like a cookbook passed between friends. Wildflower illustrations, hand-drawn icons and purple bookmark ribbons give it the character of a cottage recipe book. On a phone, the main navigation sits within thumb reach, and cooks can check off ingredients as they go.

## Features

- **Cook together.** Publish step-by-step recipes with photos, rate dishes, discover popular chefs and revisit earlier versions.
- **Plan a week.** Schedule meals, review their nutrition totals and keep a separate log of meals eaten.
- **Shop from the pantry.** Skip stocked ingredients, edit quantities and add checked groceries to the pantry.
- **Keep a personal shelf.** Organize favorites and collections, and keep private cooking notes alongside shared recipes.
- **Manage access.** An administrator creates accounts, resets passwords and moderates recipes.

<br clear="right">

## How it works

The browser uses vanilla JavaScript, CSS and SVG. A Node.js server serves the app and its same-origin API. The server stores accounts and recipes in a JSON file and keeps compressed photos separately. A single server process owns the files. The app has no runtime npm dependencies.

Each installation starts empty. The first administrator creates member accounts. Test fixtures stay out of the live cookbook.

## Local development

Use Node.js 22 or later with npm. No dependency installation is necessary.

1. Run `npm run dev` from the project directory.
2. Visit http://127.0.0.1:4174 and create your first administrator account. Use the profile menu to add members under **Admin** or sign out.
3. Edit the source files. Stop the server with Ctrl+C and repeat step 1 to rebuild.
4. Run `npm test` to check the login flow and screen rendering.

The development server binds to loopback only. The first person to complete setup becomes the admin. Keep the admin password in a password manager. Admins can reset member passwords. The admin password has no automatic recovery. Sessions expire after 12 hours or 30 days with **Keep me signed in**.

Local data and password hashes live in the ignored `.portfolio-data/` folder. Back it up privately. Do not commit it or expose the development server to the internet.

## Signing in

Use your registered name and password. Capitalization and extra spaces are ignored. The initial sign-in name comes from the profile name, and changing the display name later leaves the sign-in name unchanged. Existing duplicate names receive a numbered suffix in account creation order. Check My profile or Admin → Members for exact names.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/client/` | Browser features, HTML shell and styles. The build loads feature files in the order in `features.json`. |
| `src/server/worker.js` | Authentication, permissions and cookbook API |
| `src/shared/groceries.js` | Ingredient matching and quantity handling shared by browser and server |
| `assets/` | Artwork, icons and locally served fonts |
| `server.js` | Node HTTP server and persistent file storage |
| `build.js` | Assembles the browser and server files in `dist/` |
| `tests/` | Account, migration and interface tests with isolated fixtures |

Run `npm test` before pushing. It builds the app, exercises the API in memory, checks the browser code and tests an account migration in a temporary directory. Keep generated files in `dist/` out of Git.

## Deploy with Coolify

1. Point a dedicated hostname at the Coolify proxy and allow HTTPS. Create a new Coolify application from this public repository on branch `main`. Use a fresh storage volume and a separate domain for each installation. Select Docker Compose and use `/compose.yaml`.
2. Assign the HTTPS domain to service `cozy-cookbook`, targeting internal port **4173**. Preserve the public Host header. Redirect HTTP to HTTPS. Keep the port private.
3. In Coolify set `APP_URL` to the exact external HTTPS origin, for example `https://recipes.example.com`, with no path or port 4173. Set `SETUP_KEY` to a unique random secret generated with `openssl rand -hex 32` or a password manager. Keep it out of Git, build arguments and chat.
4. Deploy. Check `/healthz` returns `ok` and the container is healthy. The first admin enters the setup key, a name and a separate password. Once that account exists, setup closes. Add members in the admin menu.
5. Confirm that a real recipe and photo survive a redeploy. Keep the same resource and volume. Back up the volume before changes and periodically test a restore.

The Compose volume `portfolio-data` stores `/data/book.json` and uploaded WebP or JPEG photos. Run one instance on one server, with no overlapping writers during deploys. If using Dockerfile mode instead, attach a persistent volume at `/data` writable by UID 1000 before deploying. A fresh volume starts empty. Never commit the volume contents, which include private data and password hashes. Keep a private backup before any migration.

Access to cookbook data requires an account. The app limits failed logins per sign-in name in memory. Configure additional rate limiting at the proxy for internet access. Restrict access to Coolify and the backup storage.

## Assets

Font and Lucide license files are included. Custom line art is stored alongside the icon set.
