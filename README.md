# Red Line — Station Manager (Web Dashboard)

Interactive web dashboard for the **Red Line** gaming cafe management system — no product key required.

## Features
- **Stations Board**: Live tracking for Pool Tables, PS5 Consoles, Car Simulators, and Gaming PCs with running timers, live bills, pause/resume, and PS5 game-based rate switching (`GTA 6` vs other games).
- **Food & Drinks**: Categorized menu (`Snacks`, `Drinks`, `Smokes`) with quick-add to active sessions, quantity steppers, and full CRUD management.
- **Daily Report**: Revenue by hour and last-7-days charts, KPI cards, payment & food breakdowns, expandable session orders, printable/downloadable receipts, and CSV export.
- **Settings**: Currency symbol, time billing rounding, business day start hour, setup JSON export/import, and station management.
- **Keyboard Shortcuts**: `F1` help, `F11` fullscreen, `Ctrl+1–4` tab switching, station number + `Enter` / `P`, `F2` pause/resume, `F4` end session & bill.

## Live Demo Mode
When hosted statically (e.g. on Vercel or GitHub Pages), the dashboard runs entirely in the browser using `localStorage` (`demo_store.js`) pre-seeded with stations, menu items, and sample sales data so visitors can interact with every feature.
