# ThemeMint

ThemeMint is a web application that helps developers choose colours for their websites. It generates colour palettes using colour harmony rules, lets users browse thousands of ready-made palettes, and previews any palette on a sample website or on the user's own uploaded web page.

Built with React (frontend), FastAPI (backend) and MySQL (database).

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Project structure](#project-structure)
4. [Prerequisites](#prerequisites)
5. [Setup and run](#setup-and-run)
6. [Environment variables](#environment-variables)
7. [Using the application](#using-the-application)
8. [Database](#database)
9. [API overview](#api-overview)
10. [Security notes](#security-notes)
11. [Production build](#production-build)
12. [Troubleshooting](#troubleshooting)
13. [Limitations and future work](#limitations-and-future-work)
14. [Team](#team)

## Features

**For everyone (no account needed)**
- Home page with tool overview and popular palettes.
- Explore more than 12,000 palettes with search, filters (colour, style, topic) and ordering (trending, popular, random).
- Palette page with all colour values (HEX, RGB, HSL, CMYK, name) and similar palettes.
- Generator: press the spacebar to create palettes from a base colour, style and harmony; lock colours, copy HEX codes, view colour details and shades.

**For signed-in users**
- Register, sign in, forgot and reset password.
- Save palettes as themes, rename and delete them (Library).
- Like palettes. The like count of a palette goes up for every user who likes it.
- Export palettes as CSS, SCSS, JSON, Tailwind, SVG, PNG or a link.
- Contrast checker for every colour pair (WCAG levels) and a Theme Suitability Score.
- Studio:
  - Preview the palette on sample layouts (Landing, Shop, Blog) at desktop, tablet and phone widths, with a dark mode.
  - **My website:** upload an HTML page (with its CSS and images). The palette is applied to it by colour role: page background, text, brand colour and accent. The text stays readable.
  - Figma-style editor: select any element, change its text, fill (solid or gradient), stroke, corner radius and opacity, use layers, undo and redo, zoom, then export the themed page.

**For admins**
- Dashboard with statistics (users, saved themes, likes, sign-ups per day).
- Manage users (make admin, make user, delete).
- Manage website categories and theme rules (each rule links a category to a colour harmony).
- There is no admin button on the website. An admin signs in on the normal login page and is taken to the dashboard.

**Who can do what**

| Feature | Guest | User | Admin |
|---|---|---|---|
| Home, Explore, Palette pages | Yes | Yes | Yes |
| Generator (generate, lock, copy, colour details) | Yes | Yes | Yes |
| Like, Save, Export, Contrast checker | No | Yes | Yes |
| Studio, Library | No | Yes | Yes |
| Admin dashboard | No | No | Yes |

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React 18, Vite 5, plain CSS |
| Backend | Python 3.10+, FastAPI, SQLAlchemy 2, Uvicorn |
| Database | MySQL 8 (SQLite also works for quick tests) |
| Login | Password hashing with bcrypt, JWT stored in an httpOnly cookie |

## Project structure

```
ThemeMint/
  README.md
  .gitignore
  frontend/
    index.html, login.html, register.html, generator.html,
    explore.html, palette.html, studio.html, saved.html, admin.html
    package.json, vite.config.js
    src/
      main.jsx               starts the right page
      components/            Icon, AppShell, SiteNav, AuthLayout, PaletteUI,
                             SiteTheming, SiteEditor
      pages/                 one file per page
      lib/                   colour maths, palette library, recolouring engine,
                             login and API helpers
      styles/                site.css, app.css, auth.css, preview.css
  backend/
    main.py                  creates the app and the tables
    database.py              database connection
    models.py                database tables
    schemas.py               checks the data sent by the website
    security.py              password hashing, login cookie
    seed.py                  starter categories, rules and first admin
    routes/                  auth.py, public.py, themes.py, admin.py
    schema.sql               the same tables as plain SQL (optional)
    requirements.txt
    .env.example
```

## Prerequisites

Install these once:

- Python 3.10 or newer
- Node.js 18 or newer (includes npm)
- MySQL 8 and MySQL Workbench

## Setup and run

### 1. Create the database

In MySQL Workbench open a query tab and run:

```sql
CREATE DATABASE thememint_db CHARACTER SET utf8mb4;
```

The application creates all tables itself on the first start. It never creates the database, so this step is needed once.

### 2. Backend (first terminal)

```bash
cd backend
python -m venv venv
venv\Scripts\activate            # Windows
# source venv/bin/activate       # macOS / Linux
pip install -r requirements.txt
copy .env.example .env           # macOS / Linux: cp .env.example .env
```

Open `backend/.env` and fill it in (see [Environment variables](#environment-variables)). At least set your MySQL password in `DATABASE_URL`, a `SECRET_KEY` and an `ADMIN_PASSWORD`.

Start the server:

```bash
uvicorn main:app --reload
```

On the first start it creates the tables, 8 starter website categories with 16 theme rules, and the first admin account. The API documentation is available at http://localhost:8000/docs.

### 3. Frontend (second terminal)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173/index.html

Both terminals must stay open while you use the site. Next time you only need `uvicorn main:app --reload` and `npm run dev`.

## Environment variables

Set these in `backend/.env`. Never commit this file.

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | Example: `mysql+pymysql://root:YOUR_PASSWORD@localhost:3306/thememint_db`. If the password contains `@`, `#` or `/`, write them as `%40`, `%23`, `%2F`. For a quick test without MySQL use `sqlite:///./thememint.db`. |
| `SECRET_KEY` | Yes | Long random text used to sign the login cookie. |
| `ADMIN_EMAIL` | Yes | Email of the first admin (created only if no admin exists). |
| `ADMIN_PASSWORD` | Yes | Password of the first admin. Change it before the first start. |
| `DEBUG` | No | `true` shows the password reset link on the page. Use `false` in production. Default `true`. |
| `FRONTEND_URL` | No | Address of the website, default `http://localhost:5173`. |
| `COOKIE_SECURE` | No | Set `true` when the site runs on https. Default `false`. |

## Using the application

1. Open the site and browse **Explore** or try the **Generator** as a guest.
2. Click **Sign up**, fill the register form. After registering you are taken to the login page where you sign in with the same email and password.
3. After signing in you can save themes, like palettes, export, check contrast and open the **Studio**.
4. To theme your own page: Studio, **My website**, drop your `.html` file together with its `.css` and image files (or use **Try a demo page**). Click an element to edit it, then **Export themed page**.
5. Admin: sign in with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`. You are taken to the dashboard.

**Forgot password:** on the login page click *Forgot password?*, enter your email. There is no email server, so the reset link is printed in the backend terminal and, while `DEBUG=true`, also shown on the page. A link works once and expires after 30 minutes.

## Database

Eight tables. Seven come from the design document, `palette_likes` was added for the like feature.

| Table | Purpose |
|---|---|
| `users` | accounts (name, email, password hash, role USER or ADMIN) |
| `categories` | website categories (Portfolio, E-commerce, Blog, ...) |
| `theme_rules` | colour harmony rules, each belongs to a category |
| `palettes` | a palette (name, category, rule, score, generation settings) |
| `palette_colors` | the colours of a palette (HEX, RGB, HSL, name, usage, position) |
| `saved_themes` | a palette saved by a user, with custom name and design settings |
| `password_reset_tokens` | one-time reset links (only the hash is stored) |
| `palette_likes` | which user liked which Explore palette |

Relationships: a category has many theme rules. A palette can belong to a user, a category and a rule, and has many palette colours. A saved theme links one user to one palette. Likes link a user to a palette key (Explore palettes are generated in the browser, so they are identified by their colour codes).

## API overview

All routes start with `/api`. Full interactive documentation is at `/docs`.

| Area | Routes |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/reset-password` |
| Public | `GET /categories`, `GET /rules`, `GET /likes/summary` |
| Likes (signed in) | `GET /likes/mine`, `POST /likes`, `DELETE /likes/{palette_key}` |
| Themes (signed in) | `GET /themes`, `POST /themes`, `PATCH /themes/{id}`, `DELETE /themes/{id}` |
| Admin | `GET /admin/stats`, `GET /admin/users`, `PATCH /admin/users/{id}`, `DELETE /admin/users/{id}`, `POST /admin/categories`, `DELETE /admin/categories/{id}`, `POST /admin/rules`, `DELETE /admin/rules/{id}` |

## Security notes

- Passwords are hashed with bcrypt. The database never stores a plain password.
- The login is a JWT in an httpOnly cookie, so JavaScript on the page cannot read it. Nothing about the login is kept in localStorage.
- Login errors say "Incorrect email or password" for both wrong email and wrong password, so nobody can find out which emails have accounts.
- Admin routes check the role on the server, not only in the website.
- A user can only change or delete their own saved themes.
- After login the redirect target must be one of the site's own pages.
- Before going live: use a long random `SECRET_KEY`, set `DEBUG=false` and `COOKIE_SECURE=true`, serve over https and change the admin password.

## Production build

```bash
cd frontend
npm run build
```

This creates `frontend/dist`. When that folder exists, the backend serves the website too, so the whole application runs from one server:

```bash
cd backend
uvicorn main:app --host 0.0.0.0 --port 8000
```

Open http://localhost:8000/index.html. Set `FRONTEND_URL` to the address you use.

## Troubleshooting

| Problem | Fix |
|---|---|
| Red bar "Can't reach the ThemeMint server" | The backend is not running. Start it with `uvicorn main:app --reload`. |
| `Access denied for user` | Wrong MySQL password in `DATABASE_URL`. |
| `Unknown database` | The database name in `DATABASE_URL` does not match the one you created. |
| `Can't connect to MySQL server` | MySQL is not running. Start the MySQL service. |
| `cryptography package is required` | Run `pip install -r requirements.txt` again inside the virtual environment. |
| `running scripts is disabled` (PowerShell) | Use Command Prompt instead, or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. |
| Port 8000 or 5173 already in use | Close the other program, or start with a different port (`--port 8001`; also change the proxy in `frontend/vite.config.js`). |
| Cannot sign in as admin | The admin is created only when no admin exists. Check `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, or look at the `users` table. |
| Changed `.env` but nothing changed | Restart the backend. |

## Limitations and future work

- No email server: the password reset link is shown in the terminal instead of being emailed.
- Likes use their own table because Explore palettes are generated in the browser.
- The Studio recolours the page's own CSS. Images keep their colours, and styles loaded from external CDN files are themed on the elements but their hover styles may stay unchanged.
- Planned: automated tests, email sending for password reset, rate limiting on login.

## Team

- Add the names of the team members here.

## License

Add a license file (for example MIT) before publishing the repository.
