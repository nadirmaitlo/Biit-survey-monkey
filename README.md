# BIIT Survey Monkey

Full-stack survey application with a **.NET (ASP.NET Core)** backend and a **React** frontend, kept in a single parent repository.

## Repository structure

```
Biit-survey-monkey/
├── backend/                      # .NET ASP.NET Core Web API
│   ├── BiitSurveyMonkeyAPI.slnx  # Solution file
│   ├── BiitSurveyMonkey/         # C# project
│   │   ├── Controllers/          # API controllers (Auth, Survey)
│   │   ├── Data/                 # Data access (DbHelper)
│   │   ├── Models/               # Data models (User, Survey, LoginRequest)
│   │   ├── Properties/           # launchSettings.json
│   │   ├── appsettings.json
│   │   ├── appsettings.Development.json
│   │   ├── BiitSurveyMonkey.csproj
│   │   ├── BiitSurveyMonkey.http
│   │   └── Program.cs
│   ├── .gitignore                # .NET-specific ignores
│   └── ...
├── frontend/                     # React (Create React App) SPA
│   ├── public/                   # Static assets (index.html, images, favicon)
│   ├── src/                      # React source code
│   │   ├── Components/           # Reusable UI components
│   │   ├── services/             # API service layer (Axios)
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.js / index.css
│   │   └── ...
│   ├── package.json
│   ├── package-lock.json
│   ├── .env                      # React app environment variables
│   ├── .gitignore
│   ├── README.md
│   └── ...
├── .gitignore                    # Root ignores for both projects
└── README.md                     # This file
```

## Getting started

### Backend (.NET API)
```bash
cd backend
dotnet restore
dotnet run
```
The API runs on the ports configured in `launchSettings.json` / `appsettings.json` (default HTTP `5111`).

### Frontend (React)
```bash
cd frontend
npm install
npm start
```
The frontend consumes the API via `REACT_APP_API_URL` in `.env` (default `http://localhost:5111/api`).

## Notes
- `bin/`, `obj/`, `.vs/`, `*.csproj.user` (backend) and `node_modules/` / `build/` (frontend) are git-ignored — not committed.
- Original source folders were left untouched: code was copied into this clean repo.
<|close|>response<|sep|><|close|>message<|sep|>