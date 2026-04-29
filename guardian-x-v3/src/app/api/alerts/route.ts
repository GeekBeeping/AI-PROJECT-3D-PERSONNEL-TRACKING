import { NextResponse } from 'next/server'
import { getAlerts } from '@/lib/mockData'

// ── PRODUCTION MySQL ──────────────────────────────────────────
// import pool from '@/lib/db'
// const [rows] = await pool.execute(
//   `SELECT a.*, p.name AS personnelName
//    FROM alerts a
//    LEFT JOIN personnel p ON p.id = a.personnel_id
//    WHERE a.resolved = 0
//    ORDER BY a.created_at DESC LIMIT 50`
// )
// ──────────────────────────────────────────────────────────────

export async function GET() {
  try {
    return NextResponse.json({ success: true, data: getAlerts() })
  } catch (e) {
    return NextResponse.json({ success: false, error: String(e) }, { status: 500 })
  }
}
