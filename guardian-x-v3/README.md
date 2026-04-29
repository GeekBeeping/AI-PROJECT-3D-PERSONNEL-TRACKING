# GUARDIAN-X v3 — Emergency 3D Tracking System

## Quick Start (3 steps)

### 1. Install & configure
```bash
npm install
# Edit .env.local with your MySQL credentials
```

### 2. Init database
```bash
mysql -u root -p < database_schema.sql
```

### 3. Run
```bash
npm run dev
# Open http://localhost:3000
```

---

## What's New in v3

| Feature | Details |
|---|---|
| **6-floor 3D building** | Isometric projection with real depth |
| **Smoke/fog rendering** | Animated smoke puffs + window dimming per floor |
| **15 personnel** | Pre-seeded with realistic vitals |
| **18 alerts** | All visible in scrollable live feed |
| **Add Personnel** | Modal form → POST /api/add-personnel → stored in DB |
| **Floor smoke map** | Right panel shows live % per floor |
| **AI risk scoring** | O2 + smoke + HR + temp + signal age + floor risk |
| **Rotating alerts** | All 18 alerts scroll, newest at top |

---

## Deploy to Vercel

```bash
npm install -g vercel
vercel login

# Use PlanetScale / Railway / Aiven for cloud MySQL
vercel env add DB_HOST
vercel env add DB_USER
vercel env add DB_PASS
vercel env add DB_NAME

vercel --prod
```

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET | /api/personnel | All active personnel with live vitals |
| POST | /api/add-personnel | Register new unit `{name,role,badge,floor,zone}` |
| GET | /api/alerts | All alerts sorted newest first |
| POST | /api/ai-predict | Risk analysis `{personnelData:[...]}` |

---

## Sensor Integration

POST to `/api/personnel` (extend route for INSERT) from:
- **UWB**: Decawave DWM1001 anchors → TDoA triangulation
- **Camera**: YOLOv8 person detection on Raspberry Pi / Jetson
- **WiFi RTT**: Android 9+ built-in (no extra hardware)

Each POST should include: `{badgeId, x, y, floor, zone, heartRate, o2, smoke, temp}`
