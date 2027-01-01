# Backend

FastAPI + SQLAlchemy. The tables are created automatically on the first start.

## MySQL

1. In MySQL Workbench run: `CREATE DATABASE thememint_db CHARACTER SET utf8mb4;`
2. In `.env` set: `DATABASE_URL=mysql+pymysql://root:YOUR_PASSWORD@localhost:3306/thememint_db`
3. Start the server: `uvicorn main:app --reload`

`schema.sql` has the same tables if you want to create them by hand.
API list: http://localhost:8000/docs

## Files

| File | Purpose |
|---|---|
| main.py | starts the app, creates the tables |
| database.py | database connection |
| models.py | the tables |
| schemas.py | checks the data sent by the website |
| security.py | password hashing and the login cookie |
| seed.py | starter categories, rules and the first admin |
| routes/auth.py | register, login, logout, forgot and reset password |
| routes/public.py | categories, theme rules, likes |
| routes/themes.py | saved themes |
| routes/admin.py | admin only: stats, users, categories, rules |

There is no email server, so the password reset link is printed in this terminal (and shown on the page while `DEBUG=true`).
