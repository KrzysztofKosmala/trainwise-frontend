# Trainwise web

Independent React client for the local Spring Boot application. Run npm ci and npm run dev here. Open http://localhost:5173/?demo for sample plans and 50 exercises. Demo data lives in browser localStorage under trainwise-demo-v1. The demo uses the bundled catalog fixture. To regenerate it, run `node tests/catalog.js` with the backend checked out at `../trainwise`, or pass the path to its catalog seed SQL as the first argument.

For live data use http://localhost:5173/ with the local Spring profile on port 8084. Sign in in the backend tab, return and refresh. Keep both tabs on localhost for session cookies. Vite proxies /api/ and /logout locally. This is a local development configuration. A deployed build needs same-origin routing and an appropriate OAuth callback.

Adding an exercise requires a positive setsCount. Both repetition bounds are optional as a pair. The workout exercise list returns these fields. PUT updates the same fields for a single entry. Plan renaming, deletion and workout execution are outside the current API.

Run npm run build to compile and npm test for Playwright checks using installed Chrome. Tests use an isolated demo and intercepted HTTP responses. They do not authenticate with Cognito or access PostgreSQL.

Images from Unsplash. Source URLs use https://images.unsplash.com/photo- followed by the filename without .jpg. Font Manrope via Fontsource. Icons by Lucide.
