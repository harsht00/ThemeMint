# ThemeMint

Theme and colour palette generator. React frontend, FastAPI backend, MySQL database.


ThemeMint/
  frontend/   React website (Vite)
  backend/    FastAPI server and database code



## Run

1. Backend (first terminal)
```
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env      (open .env and fill in the database password)
uvicorn main:app --reload
```

2. Frontend (second terminal)
```
cd frontend
npm install
npm run dev
```

Open http://localhost:5173/index.html

## Pages

| Page | Who can open it |
|---|---|
| Home, Explore, Palette, Generator (basic) | everyone |
| Register, Login | everyone (after registering you sign in on the login page) |
| Studio, Library, Export, Contrast checker, Likes | signed-in users |
| Admin | admin only |

