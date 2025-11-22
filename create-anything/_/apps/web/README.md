# Web App

## Quick Start

- Install: `npm install`
- Start dev server: `npm run dev`
- Open: `http://localhost:4001/` (port may vary; check terminal output)

## Scripts

- `npm run dev` — launches the React Router dev server
- `npm run typecheck` — generates route types and runs TypeScript

## Environment

- Optional: set `AUTH_SECRET` and `AUTH_URL` if using auth features
- Optional: `NEXT_PUBLIC_PROJECT_GROUP_ID` for internal headers

## Troubleshooting

- If the dev server chooses another port, use the URL printed in the terminal.
- If you see a JSON parse error during auth, ensure `AUTH_SECRET` and `AUTH_URL` are configured, or skip auth pages while developing.