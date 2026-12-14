# Owner guide: deploy the demo (Vercel + Neon) and test the QR labels on a real phone

This guide covers the steps only you can do: creating accounts, handling secrets and scanning with your own phone.
It takes about 45 minutes. Do the parts in order: the site cannot be built before the database is ready (part B).

**Never paste a password, a secret or a connection string into a chat**, an AI chat included. When a step says "paste",
paste into the Vercel or Neon page, or into your own terminal.

## Using an AI assistant with this guide

Paste this to your assistant first, then work through the parts together:

> I am deploying a Next.js 16 + Prisma 7 + PostgreSQL app to Vercel, with Neon as the database, by following
> `docs/GUIDE_DEPLOYMENT.md` in my repository. Help me do one step at a time and tell me what I should see after each step.
> Never ask me for passwords, secrets or connection strings: I enter them myself in Vercel, Neon or my terminal.
> If a result differs from what the guide says, help me read the error message before trying anything else.

## What you need

- The repository pushed to GitHub, with the latest commits.
- On your Mac: the project folder, Node 20 or later, `npm install` already run.
- 3 to 5 printed labels later on (an ordinary A4 printer is enough).

---

## Part A · Create the accounts (10 min)

1. **Neon** (database): go to https://neon.tech, sign up (with GitHub or an e-mail address). The free plan is enough.
2. **Vercel** (hosting): go to https://vercel.com/signup, choose **Continue with GitHub**, and allow access to the repository
   (you can allow this repository only). The free "Hobby" plan is enough for a demo.

✅ You can open both dashboards.

## Part B · Create and fill the database (10 min)

1. In Neon, create a project:
   - **Name:** `boncoin-demo`.
   - **PostgreSQL version:** 17.
   - **Region:** **AWS Europe Central 1 (Frankfurt)**, the one closest to Morocco among the common choices.
2. Open **Connect** on the project page. You need **two** connection strings:
   - **Pooled** (the "Connection pooling" switch is ON; the host contains `-pooler`). It goes in Vercel (part C).
   - **Direct** (switch OFF, no `-pooler`). It is used once from your Mac, just below.
   Keep this page open, and don't save either string in a file in the repository.
   **In both strings, replace `sslmode=require` with `sslmode=verify-full`** (keep `channel_binding=require`). This is the same
   protection the driver applies today: it checks the certificate and the server name. Writing it out stops the "SECURITY WARNING"
   about `sslmode`, and keeps that protection when the driver changes in pg v9.
3. In a terminal, in the project folder, create the tables and the demo catalogue in Neon, using the **direct** string.
   Choose a **new strong admin password** for the online demo (at least 12 characters; keep it in a password manager):

   ```bash
   export DATABASE_URL='<direct connection string from Neon>'
   npx prisma migrate deploy
   ADMIN_PASSWORD='<new strong admin password>' npm run db:seed
   unset DATABASE_URL
   ```

   The quotes matter. `export` applies to this terminal only. Your local `.env` is not changed.

✅ `migrate deploy` ends with "All migrations have been successfully applied", and the seed prints
"Seeded 80 demo products … 81 QR labels … Admin: admin@demo.local".
In Neon's **Tables** view, `Product` has 80 rows.

❌ If you see "password authentication failed", the string was copied incompletely: copy it again with Neon's copy button.
If you see "DATABASE_URL is not set" or "Environment variable not found", run the `export` line again in the same terminal.

## Part C · Create the Vercel project (10 min)

1. In Vercel, choose **Add New… → Project**, then **Import** the repository. The framework is detected as **Next.js**. Leave the
   build settings as they are.
2. Before you click **Deploy**, open **Environment Variables** and add these variables (for the "Production" and "Preview" environments):

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the **pooled** Neon string (with `-pooler`) |
   | `ADMIN_SESSION_SECRET` | a new random value: run `openssl rand -base64 32` in a terminal and paste the result |
   | `GEMINI_API_KEY` | optional: your Gemini key. Without it, the assistant runs in "Mode démo" |

   Do not add `NEXT_PUBLIC_SITE_URL` yet: you will know the address after the first deployment.
   Do not add `ADMIN_PASSWORD` either: the site only stores its hash, which the seed already wrote in part B. The site
   never needs the password itself.
3. Click **Deploy**. The build takes 2 to 4 minutes. It reads the catalogue, which is why part B came first.
4. After the deployment: open **Settings → Functions → Function Region** and choose **Frankfurt (fra1)**, the same region as the
   database. Otherwise every page would cross the Atlantic. Then redeploy (step D2).

✅ The deployment shows **Ready**, with a production address such as `https://boncoin-demo.vercel.app`.

❌ If the build fails with a database error, check that `DATABASE_URL` is set for "Production". The pooled string must
contain `sslmode=verify-full` (part B step 2).

> **A variable only applies to new deployments.** After adding or changing any variable in Vercel, go to **Deployments**, open
> the latest deployment, and choose **⋯ → Redeploy**. Otherwise the site keeps running with the old values.

## Part D · Set the public address and redeploy (5 min)

QR labels contain the full site address. It must be the real public address, never `localhost`.

1. Copy the production address shown by Vercel (**Domains**, for example `https://boncoin-demo.vercel.app`), without a trailing `/`.
2. Add the variable `NEXT_PUBLIC_SITE_URL` with that value (Production and Preview). Then go to **Deployments**, open the latest
   deployment, and choose **⋯ → Redeploy**. This step is required: this value is fixed when the site is built.

✅ Open `<address>/admin` and log in with `admin@demo.local` and the password you chose in part B. On **Étiquettes QR**, there is **no** red message "N'imprimez pas encore".
If the message is there, `NEXT_PUBLIC_SITE_URL` is missing or wrong: fix it and redeploy.

> Use the **production** address (the one listed under Domains). Vercel protects the other deployment addresses
> (previews) with a login, so a phone scanning a label that points to them would hit a Vercel login page.

## Part E · Check the site (5 min)

On your computer, at the production address:

- [x] The home page shows the "Démonstration" banner and photos.
- [x] Searching `refrigirateur` (misspelt on purpose) finds refrigerators.
- [x] A product page opens; the assistant answers "Est-ce adapté à une famille de 5 ?".
- [x] Add a product to the cart, place a demo order with pickup: the order page shows a reference `DEMO-…`.
- [x] `/admin` → **Statistiques** shows non-zero counts after these steps.
- [x] `/admin` → **Diagnostic**, which shows everything this deployment reads, without any secret:
  - **Assistant:** if you set a Gemini key, the page shows "Assistant IA (Gemini)", "Clé GEMINI_API_KEY : présente", and **Tester Gemini** answers "Gemini répond (HTTP 200…)".
  - **Déploiement:** "Commit" is the first 7 characters of your latest pushed commit (compare with GitHub).
  - **Base de données:** "verify-full". "Adresse des étiquettes" shows "adresse publique correcte".

## Part F · Real phone test with printed labels (15 min)

1. In `/admin/qr`, use **Imprimer** to print the label sheet at 100 % scale. Cut out 3 labels, including the one for
   "Réfrigérateur 2 portes 450 L No Frost".
2. Do these checks on your phone (camera app, mobile data rather than Wi-Fi if possible), and tick each one:

- [x] **Scan:** the camera recognises the code. The address shown starts with your production address, then `/q/`.
- [x] **Right product, store mode:** the fridge page opens with the "Mode magasin" banner.
- [x] **Assistant:** "Poser une question sur ce produit" goes to the assistant; it answers.
- [x] **Store mode is kept:** open another product from the page; the banner is still there.
- [x] **Back online keeps your choices:** add a favourite and a cart item, choose "Passer en ligne": the banner disappears,
      and the favourite and cart are still there.
- [x] **Scan is counted:** in `/admin/qr` on the computer, that label's scan count went up.
- [x] **Deactivated label:** deactivate one label in `/admin/qr`, then scan it: a clear page explains that the label was removed
      and offers a search. Reactivate it afterwards.
- [x] **Admin change shows in both modes:** in `/admin/products`, change the fridge price. Reload the page on the phone
      (store mode) and on the computer (online): both show the new price. Restore the old price.
- [x] **In-app scanner:** on the site, open **Scanner** in the bottom bar, allow the camera, and scan another label.

> **Validation record (2026-12-14):** every check in parts E and F passed on the production site
> (https://boncoin-theta.vercel.app), including the in-app scanner on a real iPhone after the compatibility fix. The results and the
> problems fixed on the way are recorded in `IMPLEMENTATION_PLAN.md` ("Final production validation").

## Part G · Tell me how it went

Send me only:

1. The production address (it is public; it contains no secret).
2. The ticked or unticked boxes from parts E and F. For each unticked box, say what you saw instead (a screenshot helps).

You can also tick the boxes in this file and commit it. I will record the results in `IMPLEMENTATION_PLAN.md` and fix any problem.

## Troubleshooting

### The assistant says "Mode démo" although you added a Gemini key
1. Open `/admin/diagnostic`. If "Clé GEMINI_API_KEY" shows **absente sur ce déploiement**, the running deployment does not have the key.
   In Vercel, **Settings → Environment Variables**, check:
   - the name is exactly `GEMINI_API_KEY`, with no space before or after it;
   - the value has no quotes;
   - **Production** is ticked.

   Then **Redeploy** (see the note in part C). Reload the diagnostic page: it should now say "présente".
2. If `ASSISTANT_MODE` shows "demo (mode démo forcé)", delete the `ASSISTANT_MODE` variable in Vercel, then Redeploy.
3. If the key is present, click **Tester Gemini**. The page explains the result:
   - **400:** the key was refused;
   - **403:** the key has no access to the Gemini API;
   - **404:** unknown model;
   - **429:** quota reached;
   - **503:** Google is overloaded.

   Fix the key in Google AI Studio if needed (never paste it in a chat), update it in Vercel, then Redeploy.
4. **Vercel → Logs:** each question writes one line, without the question itself:
   - `[assistant] mode=ia key=present … answeredBy=ia` means Gemini answered;
   - `mode=demo key=missing` means the key is missing;
   - `answeredBy=demo-fallback:… detail=…` means Gemini was called but its answer was not used. The detail gives Google's status.

### "SECURITY WARNING: The SSL modes 'prefer', 'require', and 'verify-ca' are treated as aliases for 'verify-full'"
The connection string says `sslmode=require`. Replace it with `sslmode=verify-full` in Vercel's `DATABASE_URL` (Production and
Preview), then Redeploy. To check the direct string from your Mac without changing anything (read-only):

```bash
export DATABASE_URL='<direct connection string, with sslmode=verify-full>'
npx prisma migrate status
unset DATABASE_URL
```

Expected: "Database schema is up to date!" and no warning. `/admin/diagnostic` then shows "verify-full".
Never use `sslmode=no-verify` or `uselibpqcompat=true`: they turn certificate checking off.

## Later: reset the online demo

To reset the online catalogue (after a demo, for example), repeat part B step 3 with the **direct** string, then redeploy on
Vercel (**⋯ → Redeploy**) so that no cached page shows old data. This deletes the demo orders and statistics.

## Good to know

- The free Neon plan pauses the database after a few minutes without traffic. The first page after a pause takes
  1 to 2 seconds longer. Open the site a few minutes before a presentation.
- Request limits (spam protection) are counted per server instance. That is enough for a demo, not for real traffic.
- With a free Gemini key, Google may throttle the assistant (it then switches to "Mode démo" and says so) and may use the
  questions to improve its products. A paid key avoids both.
