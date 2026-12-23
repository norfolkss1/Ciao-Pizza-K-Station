# Ciao Pizza K-Station

Kitchen hub for Ciao Pizza — one app, four tabs (+ Admin):

| Tab | What it does |
|---|---|
| **Order Board** | Chillers & stores ordering list by category (vegetables, fruit, dairy, meat, fish, pasta, dry store, oils & sauces, tins, bakery, frozen, drinks). Set quantities, add notes, copy/print the order sheet, mark as sent. Everyone can add items; only admin can delete. |
| **Prep List** | Live prep board built from the *Ciao Pizza Daily Prep List* (Shared Preps, Starters, Fresh Pasta, Sourdough Pizza, Dessert, Kids). Set a **par** per dish (Park / restore dishes from the board or the prep sheet), tick off components, add notes, auto-shows which **shared preps** the active dishes need, prep sheet / print, park items, close the day to History. Synced live between phones. |
| **Use Records** | Recipe book built from *CIAO PIZZA — USE RECORD 2026* (29 recipes with dish photos and the 14-allergen matrix) plus drafts for the rest. Each recipe has one tab per element (main + sub-recipes), all in the same format (yield, storage, ingredients, method, YouTube link, notes); scalable quantities; Draft/Confirmed status. Admin 1 edits, adds elements and photos; everyone else requests changes. No costing. |
| **Hygiene** | Daily walk-through (Head Chef can edit the checklists: add/rename/reorder/delete areas and checks) (Opening / Mid-service / Closing), fridge & freezer temperature log, ✓ / ⚠ per check. ⚠ opens an issue with **photo**, creates a **task** for Engineering / Stewarding / Kitchen. Tasks tab tracks pending work, start/done (with after-photo). Log tab = history. |
| **Admin** | Accounts & PINs, close day, CSV exports, purge old records. |

## Accounts
Everyone gets their own account (Admin → Accounts); the account name is shown on everything they tick, order or log — there is no name prompt.
| Role | Can do |
|---|---|
| **Admin 1** (Head Chef) `2222` | Everything. Only Admin 1 can edit/confirm recipes, approve recipe change requests, and manage all accounts & PINs. |
| **Admin 2** `5555` | Same as Admin 1 except: cannot edit/approve recipes (can request changes), and in Admin can only add basic kitchen-team accounts (cannot see or change Admin 1). |
| Kitchen Team `1111`, Stewarding `3333`, Engineering `4444` | Use all tabs; request recipe changes; complete tasks for their own department. |
Change every default PIN straight after first login.

## Go live — GitHub Pages (website) + Firebase (database only)
This is a **new, separate Firebase project** — nothing from the previous restaurant is reused.

**A. Firebase (database)**
1. Firebase console → **Create a project** (e.g. `ciao-pizza-k-station`; Analytics and Gemini off).
2. **Build → Firestore Database → Create database** → production mode, region near Dubai.
3. **Project settings → Your apps → Web (</>)** → register (no Hosting) → copy the config into `js/firebase-config.js`.
4. **Firestore → Rules tab** → paste the contents of `firestore.rules` → **Publish**. *(Re-publish whenever this file changes — the latest version covers every `ks_…` collection.)*
   (Or with the CLI: put your project id in `.firebaserc`, then `firebase deploy --only firestore`.)

**B. GitHub (website)**
1. Create a GitHub repo, push this folder to `main`:
   ```
   git init && git add . && git commit -m "Ciao Pizza K-Station"
   git branch -M main && git remote add origin https://github.com/YOU/ciao-pizza-k-station.git && git push -u origin main
   ```
2. Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Open the **Actions** tab — "Deploy to GitHub Pages" runs on every push. Site: `https://YOU.github.io/ciao-pizza-k-station/`.
4. Open it on each phone → *Add to Home Screen*.

Until the config in step A3 is filled in, the app runs in **local demo mode** (data stays on that device).
Note: GitHub Pages on a *private* repo needs a paid GitHub plan; on a free account use a public repo (the Firebase keys in a web app are not secret, but see Hardening).

## Notes
- **Photos** (hygiene issues, task completion, recipes) are compressed in the phone and stored in Firestore (`ks_photos`), so no paid Storage bucket is needed. Recipe photos: open a recipe as Head Chef → *Add photo*.
- **Recipes are DRAFTS** written from the prep list and menu names; quantities need the Head Chef's confirmation (*Mark confirmed*). Edit freely in-app, or in `js/data-recipes.js`.
- Prep list items live in `js/data-board.js`; hygiene checks and temperature units in `js/data-hygiene.js`.
- **Hardening**: in Google Cloud → APIs & Services → Credentials you can restrict the web API key to your `https://YOU.github.io/*` address. PINs live in Firestore and rules are open to the app's collections, so treat the link as internal. For stronger control enable Firebase Authentication (anonymous) and change the rules to `request.auth != null`.
