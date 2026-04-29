import { NextResponse } from 'next/server'
import { addPersonnel } from '@/lib/mockData'

// ── PRODUCTION MySQL ───────────────────────────────────────────────────
// import pool from '@/lib/db'
// const [result] = await pool.execute(
//   'INSERT INTO personnel (name, role, badge_id) VALUES (?, ?, ?)',
//   [name, role, badge]
// )
// const personnelId = (result as any).insertId
// await pool.execute(
//   `INSERT INTO location_snapshots
//    (personnel_id, x, y, floor, zone, status, heart_rate, o2_saturation, smoke_density, temp)
//    VALUES (?, ?, ?, ?, ?, 'safe', 80, 97, 0.05, 25)`,
//   [personnelId, Math.random()*10-5, Math.random()*8-4, floor, zone]
// )
// ───────────────────────────────────────────────────────────────────────

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { name, role, badge, floor, zone } = body

    if (!name?.trim() || !role?.trim() || !badge?.trim()) {
      return NextResponse.json({ success: false, error: 'name, role and badge are required' }, { status: 400 })
    }

    const entry = addPersonnel({
      name:  name.trim().toUpperCase(),
      role:  role.trim(),
      badge: badge.trim().toUpperCase(),
      x: (Math.random() - 0.5) * 18,
      y: (Math.random() - 0.5) * 14,
      floor: Math.max(1, Math.min(6, parseInt(floor) || 1)),
      status: 'safe',
      heartRate: 75 + Math.floor(Math.random() * 20),
      o2: 96 + Math.floor(Math.random() * 3),
      smoke: 0.03 + Math.random() * 0.08,
      temp: 25 + Math.random() * 4,
      zone: zone?.trim() || 'Lobby',
    })

    return NextResponse.json({ success: true, data: entry })
  } catch (e) {
    return NextResponse.json({ success: false, error: String(e) }, { status: 500 })
  }
}
