# Grind School CMS

Aggressive inline skating course — public website + admin CMS.

- **Public site** (`/`) — anyone can view the course (levels, tricks, videos, images, EN/IT toggle).
- **Admin** (`/admin`) — protected by username/password, lets you edit **everything**: site texts, levels (L0…Ln), tricks, and extra content blocks (HTML, YouTube, image-by-URL), all multilingual.

Stack: Node.js + Express + MongoDB (Mongoose). No build step.

---

## 1. Run locally (zero setup preview)

```bash
npm install
npm start
```

Without `MONGODB_URI` the app runs in **in-memory mode**: it seeds the full EN/IT course and everything works, but **changes are lost on restart**. Perfect for trying it out.

- Site: http://localhost:3000
- Admin: http://localhost:3000/admin — user `admin`, password `admin` (defaults; set env vars to change)

To run locally **with persistence**, copy `.env.example` to your shell env (or use a tool like `dotenv`) and set `MONGODB_URI`.

## 2. Create the database (MongoDB Atlas, free)

1. Create a free cluster at https://www.mongodb.com/cloud/atlas
2. **Database Access** → add a database user (username + password).
3. **Network Access** → add `0.0.0.0/0` (allow from anywhere — Render's IPs are dynamic).
4. **Connect → Drivers** → copy the connection string and add a database name, e.g.:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/grindschool?retryWrites=true&w=majority`

On first boot with an **empty** database the app auto-seeds the complete EN/IT course (5 levels, 35 tricks).

## 3. Deploy on Render

**Option A — Blueprint (recommended).** Push this folder to a GitHub repo, then on Render: **New → Blueprint**, select the repo. `render.yaml` defines the service; you'll be prompted for the three environment variables:

| Variable | Value |
|---|---|
| `MONGODB_URI` | your Atlas connection string |
| `ADMIN_USER` | your admin username |
| `ADMIN_PASSWORD` | a strong password |

**Option B — Manual.** New → Web Service → connect the repo → Runtime *Node*, Build `npm install`, Start `npm start`, then add the same three env vars.

Once live: `https://your-app.onrender.com` is the public site, `/admin` is your editor (the browser will ask for the credentials).

> Free-tier note: Render free web services sleep after inactivity — the first request after a while takes ~30 s. Data is safe in Atlas regardless.

## 4. Using the admin

- **Site settings & texts** — every label, hero line and footer text, per language. The *Languages* field controls which language tabs exist site-wide: add `es` and save → Spanish tabs appear everywhere (empty, ready to fill). The first language in the list is the fallback.
- **Levels** — add (header button), rename, reorder (↑↓), delete (deletes its tricks too). Numbering L0…Ln follows the order automatically.
- **Tricks** — every field is editable: name, family, difficulty, level, order, main YouTube video (paste an ID **or any YouTube URL**), extra links, the "more tutorials" search query, the Book of Grinds position render reference, description / steps / mistakes / prerequisites per language (HTML allowed).
- **Content blocks** — per trick, add any number of: **HTML** block (multilingual), **YouTube** block, **Image by URL** block (multilingual caption). Reorder and delete inline. They render after the trick's video on the public site.
- Remember to press **Save** — switching language tabs keeps your unsaved edits, but leaving the page loses them.

## 5. Re-seeding (destructive)

`npm run seed` (with `MONGODB_URI` set) **wipes all content** and reloads the original EN/IT course from `seed-data.js`. Use only if you want a factory reset.

## Project structure

```
server.js        Express app: public API, admin API (Basic Auth), static hosting
db.js            Data layer: MongoDB via Mongoose, or in-memory fallback
seed-data.js     Full EN/IT course content (auto-generated from the original page)
scripts/seed.js  Manual destructive re-seed
public/          Public site (index.html, app.js, style.css)
admin/           Admin SPA (served only with valid credentials)
render.yaml      Render blueprint
```

## Content credits

Trick taxonomy & 3D position renders: [Book of Grinds](https://bookofgrinds.com) (CC BY-NC-SA 4.0). Video tutorials by ThisIsSoul, Back to Blading, SkaMiDan, Acosta Blades, Ricardo Lino, Michael Witzemann — support the channels.
