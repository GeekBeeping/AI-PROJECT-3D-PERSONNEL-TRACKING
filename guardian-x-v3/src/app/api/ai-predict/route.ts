import { NextResponse } from 'next/server'

function calcRisk(p: any): { score: number; factors: string[]; recommendation: string } {
  const factors: string[] = []
  let score = 0

  // Oxygen
  if      (p.o2 < 78) { score += 50; factors.push('CRITICAL: O2 below 78% — hypoxia imminent') }
  else if (p.o2 < 85) { score += 35; factors.push('CRITICAL: O2 severely low (<85%)') }
  else if (p.o2 < 92) { score += 18; factors.push('WARNING: Low oxygen level (<92%)') }

  // Smoke
  if      (p.smoke > 0.90) { score += 35; factors.push('CRITICAL: Near-lethal smoke density') }
  else if (p.smoke > 0.75) { score += 22; factors.push('WARNING: Extreme smoke exposure (>75%)') }
  else if (p.smoke > 0.50) { score += 12; factors.push('WARNING: High smoke density (>50%)') }

  // Heart rate
  if      (p.heartRate > 155) { score += 25; factors.push('CRITICAL: Severe cardiac stress (>155 BPM)') }
  else if (p.heartRate > 140) { score += 15; factors.push('WARNING: Elevated heart rate (>140 BPM)') }
  else if (p.heartRate > 120) { score +=  6; factors.push('MONITOR: Raised heart rate (>120 BPM)') }

  // Temperature
  if      (p.temp > 65) { score += 20; factors.push('CRITICAL: Extreme heat exposure (>65°C)') }
  else if (p.temp > 50) { score += 12; factors.push('WARNING: High body temperature (>50°C)') }
  else if (p.temp > 40) { score +=  5; factors.push('MONITOR: Elevated temperature (>40°C)') }

  // Signal age
  const ageSec = (Date.now() - p.lastSeen) / 1000
  if      (ageSec > 45) { score += 30; factors.push(`CRITICAL: No signal for ${Math.floor(ageSec)}s`) }
  else if (ageSec > 15) { score += 15; factors.push(`WARNING: Signal lost ${Math.floor(ageSec)}s ago`) }

  // Floor risk (higher floors = longer rescue)
  if (p.floor >= 5) { score += 8; factors.push(`INFO: High floor location (Floor ${p.floor})`) }

  const final = Math.min(100, score)
  const recommendation =
    final >= 75 ? 'IMMEDIATE EVACUATION — DISPATCH RESCUE NOW' :
    final >= 55 ? 'DEPLOY RESCUE TEAM IMMEDIATELY' :
    final >= 35 ? 'SEND BACKUP + INCREASE CHECK-IN FREQUENCY' :
    final >= 15 ? 'MONITOR CLOSELY — PREPARE RESPONSE' : 'NOMINAL — CONTINUE MONITORING'

  return { score: final, factors, recommendation }
}

export async function POST(req: Request) {
  try {
    const { personnelData } = await req.json()
    const predictions = personnelData.map((p: any) => ({
      id: p.id, name: p.name,
      ...calcRisk(p),
      modelVersion: 'GUARDIAN-AI v3.1.0',
      timestamp: new Date().toISOString(),
    }))
    const critical = predictions.filter((p: any) => p.score >= 75).length
    const high     = predictions.filter((p: any) => p.score >= 55 && p.score < 75).length
    return NextResponse.json({
      success: true,
      predictions,
      summary: {
        overallRisk: critical > 0 ? 'CRITICAL' : high > 0 ? 'HIGH' : 'MODERATE',
        criticalCount: critical,
        highCount: high,
      },
    })
  } catch (e) {
    return NextResponse.json({ success: false, error: String(e) }, { status: 500 })
  }
}
