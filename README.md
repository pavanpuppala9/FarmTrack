# FarmTrack — Farmer Profit Tracker

A beginner-friendly farmer finance dashboard built with HTML, CSS, JavaScript and Supabase.

## Features
- Email/password sign-up and sign-in
- Cloud database shared across devices when signed in to the same account
- Multiple farmer profiles (create, view, edit, delete)
- Income, operating expense and investment transactions (create, view, edit, delete)
- Land parcel and crop records (create, view, edit, delete)
- Farmer filter, crop performance summary and financial chart
- Responsive desktop and mobile layout
- Row Level Security: each account can access only its own records

## Part A — Create the Supabase cloud database
1. Go to https://supabase.com/ and create a free project.
2. Choose a project name, database password and region. Save your database password privately.
3. Wait until the project is ready.
4. In the Supabase dashboard, open **SQL Editor** → **New query**.
5. Open `supabase-setup.sql` in VS Code, copy all its contents, paste into the SQL Editor and click **Run**.
6. Open **Project Settings** → **API** (or **Data API / API Keys**, depending on the dashboard layout).
7. Copy the **Project URL** and the **anon / publishable key**. Never use or share the `service_role` / secret key in browser code.

## Part B — Connect this website
1. In VS Code, open `config.js`.
2. Replace `PASTE_YOUR_SUPABASE_PROJECT_URL` with your Project URL.
3. Replace `PASTE_YOUR_SUPABASE_ANON_KEY` with your anon/publishable key.
4. Save `config.js`.

Example format only:
```js
window.FARMTRACK_CONFIG = {
  SUPABASE_URL: "https://your-project-id.supabase.co",
  SUPABASE_ANON_KEY: "your-public-anon-or-publishable-key"
};
```
The anon/publishable key is designed for browser use when Row Level Security is enabled. Do not paste a service-role key.

## Part C — Run in VS Code
1. Extract the ZIP file.
2. In VS Code choose **File → Open Folder** and select the extracted `Farmer-Profit-Tracker` folder.
3. Install the **Live Server** extension by Ritwick Dey if not already installed.
4. Right-click `index.html` → **Open with Live Server**.
5. Create an account using your email and a password of at least 6 characters.
6. If Supabase email confirmation is enabled, open the confirmation email before signing in. For initial testing, you can adjust confirmation settings in Supabase Authentication settings.
7. Sign in and add a farmer before adding transactions or land.

## Important notes
- The website is a client-side prototype, not a registered accounting or tax system.
- Dashboard net cash result is calculated as income − operating expenses − investment. It is a cash-flow view; investments may be capital assets and may be treated differently in formal accounting.
- Data is stored in Supabase, not only in the browser. Sign in to the same account on another device to see the same records.
- Never share your Supabase database password or service-role key.
- Keep regular backups of important farm records.
- This project loads Supabase JS, Chart.js and Google Fonts from CDNs, so internet access is required.

## Troubleshooting
- If you see a message about connecting the cloud database, check `config.js` for the correct URL and anon/publishable key.
- If sign-up succeeds but sign-in does not, check your email confirmation settings and inbox.
- If data loading fails, confirm that `supabase-setup.sql` ran successfully and that all three tables exist in Supabase Table Editor.
- If the browser shows an RLS error, re-run the SQL setup script and check that you are signed in.
- If CSS is missing, ensure `index.html` and `style.css` are in the same folder and that the link is `<link rel="stylesheet" href="./style.css">`.


## Map and Telugu language upgrade

After replacing the website files with this updated version:

1. Open your Supabase project.
2. Go to **SQL Editor → New query**.
3. Open `map-upgrade.sql` from this ZIP, copy all its SQL, paste it into the SQL Editor and click **Run**.
4. Upload/commit the updated website files to the root of your GitHub `main` branch. Keep the existing `config.js` values for your Supabase project.
5. Wait for GitHub Pages to redeploy, then refresh your website.

### Drawing field boundaries

1. Sign in and open **Land & crops → Add land**.
2. Choose the farmer and enter the field name.
3. Zoom and pan the OpenStreetMap map to the farm.
4. Select the polygon drawing tool in the map toolbar and click each field corner. Finish by clicking the first point / double-clicking the final point.
5. Use the edit tool to adjust corners, or the delete tool / **Clear boundary** to remove the outline.
6. The area is calculated automatically. Select acres, cents or hectares to display the converted area, then save.

If you do not draw a boundary, you can still enter the area manually as before.

### Map data and privacy

- The map uses Leaflet and OpenStreetMap tiles. It does not require a Google Maps API key.
- OpenStreetMap map tiles require internet access and attribution. The public tile service is subject to its usage policy; do not bulk-download tiles or use it for heavy commercial traffic.
- Field boundary coordinates are stored in the existing `land_parcels` row in Supabase. Existing row-level security policies continue to protect the rows by account.
- The language selector currently provides English and Telugu interface translations. Some user-entered values (farmer names, village names, crop names and notes) remain exactly as entered.
