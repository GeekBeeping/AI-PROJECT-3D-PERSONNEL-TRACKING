import { NextResponse } from 'next/server'
import { getPersonnel } from '@/lib/mockData'

// ── PRODUCTION MySQL (uncomment when DB ready) ──────────────────────────
// import pool from '@/lib/db'
// const [rows] = await pool.execute(`
//   SELECT p.id, p.name, p.role, p.badge_id AS badge,
//          ls.x, ls.y, ls.floor, ls.zone, ls.status,
//          ls.heart_rate   AS heartRate,
//          ls.o2_saturation AS o2,
//          ls.smoke_density AS smoke,
//          ls.temp,
//          UNIX_TIMESTAMP(ls.recorded_at)*1000 AS lastSeen
//   FROM personnel p
//   JOIN location_snapshots ls ON ls.id = (
//     SELECT id FROM location_snapshots
//     WHERE personnel_id = p.id ORDER BY recorded_at DESC LIMIT 1
//   ) WHERE p.active = 1
// `)
// ────────────────────────────────────────────────────────────────────────

export async function GET() {
  try {
    const data = getPersonnel().map(p => ({
      ...p,
      x: p.x + (Math.random() - 0.5) * 0.5,
      y: p.y + (Math.random() - 0.5) * 0.5,
      heartRate: Math.max(55, p.heartRate + Math.floor((Math.random() - 0.5) * 10)),
      o2:   Math.max(70, Math.min(99, p.o2   + (Math.random() - 0.5) * 2)),
      smoke: Math.max(0,  Math.min(1,  p.smoke + (Math.random() - 0.5) * 0.04)),
      temp:  Math.max(20, p.temp + (Math.random() - 0.5) * 1.5),
      lastSeen: p.status === 'danger' ? p.lastSeen : Date.now() - Math.floor(Math.random() * 5000),
    }))
    return NextResponse.json({ success: true, data })
  } catch (e) {
    return NextResponse.json({ success: false, error: String(e) }, { status: 500 })
  }
}
