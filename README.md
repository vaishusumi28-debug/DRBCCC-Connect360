# DRBCCC Connect360

College-wide event and activity portal with:
- Shift 1 and Shift 2 departments
- Department-wise activity browsing
- Common college events
- One shared administrator login
- Admin can add, edit and delete activities for any department
- Optional WhatsApp group link on each activity
- Visitor counter

## Important: local demo database
This version uses a local JSON file database (`server/data/db.json`). It does not need MongoDB Atlas or a separate database installation. Activities remain saved on this computer in that file.

If your college strictly requires MongoDB Atlas, this local version is for getting the website running and demonstrating the features; it is not an Atlas submission.

## Run on Windows

1. Install Node.js LTS: https://nodejs.org/
2. Extract this ZIP.
3. Open the extracted `DRBCCC-Connect360-Full-Stack` folder in VS Code.
4. Open Terminal in that folder.
5. Run:

   ```bash
   npm install
   ```

6. Copy `server/.env.example` to `server/.env`.
7. Set your own admin password in `server/.env`.
8. Run:

   ```bash
   npm run dev
   ```

9. Open the exact Local URL shown by Vite, normally `http://localhost:5173/`.

## Admin
Open `/admin` from the website. Default email is `admin@connect360.local`.
Set your own `ADMIN_PASSWORD` in `server/.env` before running.

## Troubleshooting
- If Vite says port 5173 is in use, it may use 5174. Open the exact URL printed in the terminal.
- If a port is already running, stop the older terminal with Ctrl+C before restarting.
- Do not upload `.env` or share passwords publicly.
