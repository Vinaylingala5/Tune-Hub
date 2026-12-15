# TuneHub

TuneHub is a music streaming web app with three roles: **artists** upload songs and albums, **listeners**
discover them, build playlists and like songs, and an **admin** oversees everything.

## Features

- **Listeners**: browse albums and songs, filter by genre, search, like songs, create and reorder playlists,
  follow artists, queue songs (play next / add to queue), shuffle and repeat, and resume where they left off.
- **Artists**: upload singles (with their own cover) or whole albums (with an album cover) and see likes.
- **Admin**: dashboard with platform stats, and an overview of artists, accounts and songs.
- **Player**: persistent bottom player with seek, volume, queue panel, keyboard shortcuts and media keys.
- **Premium** (optional): Razorpay payment unlocks listening for listeners; set `PREMIUM_REQUIRED=false` to skip it.

## Technologies

- **Frontend**: React + TypeScript (Vite), served by nginx, in `frontend/`
- **Backend**: Java 17, Spring Boot 3 REST API, Spring Security (session cookie + CSRF), in `backend/`
- **Database**: PostgreSQL (Neon in the cloud; optional local Postgres via the `localdb` compose profile)
- **Payments**: Razorpay

## Run it

```bash
cp .env.example .env      # fill in values; for local http also set COOKIE_SECURE=false
docker compose up -d --build
```

Open http://localhost:8080 (override with `PORT`). Log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`;
listeners and artists register themselves.

Development without Docker: `cd backend && sh mvnw spring-boot:run` (needs a Postgres database and the env vars
in `.env.example`), then `cd frontend && npm install && npm run dev` (http://localhost:5173, `/api` is proxied to :8080).

Secrets live only in `.env` (git-ignored) or the host's environment settings, never in the code.

## Contributing

Issues and pull requests are welcome.
