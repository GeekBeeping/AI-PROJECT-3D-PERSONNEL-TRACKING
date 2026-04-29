'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import dynamic from 'next/dynamic'

const Building3DScene = dynamic(() => import('./Building3DScene'), { ssr: false })

/* ─────────────── TYPES ─────────────── */
interface Personnel {
  id: number; name: string; role: string; badge: string;
  x: number; y: number; floor: number;
  status: string; heartRate: number; o2: number; smoke: number; temp: number;
  lastSeen: number; zone: string;
}
interface Alert  { id: number; type: string; message: string; severity: string; time: number }
interface Pred   { id: number; name: string; score: number; factors: string[]; recommendation: string }

/* ─────────────── HELPERS ─────────────── */
const timeAgo = (ms: number) => {
  const s = Math.floor((Date.now() - ms) / 1000)
  return s < 60 ? `${s}s ago` : `${Math.floor(s / 60)}m ${s % 60}s ago`
}
const statusColor = (s: string) => s === 'danger' ? '#ff0033' : s === 'warn' ? '#ff6600' : '#00ff88'
const severityColor = (s: string) => s === 'critical' ? '#ff0033' : s === 'high' ? '#ff6600' : s === 'medium' ? '#ffcc00' : '#00ff88'

const FLOORS = 6
const FLOOR_H = 4          // metres between floors
const FLOOR_ZONES: Record<number,string[]> = {
  1: ['Lobby','Server Room','Cafeteria','Security Desk'],
  2: ['Office A','Office B','Stairwell A','Stairwell B'],
  3: ['Lab','Storage','Conference Rm','Basement Access'],
  4: ['Pump Room','Conference Rm','Roof Stair','Utility'],
  5: ['Roof Access','Command Post','Mechanical','Comms'],
  6: ['Penthouse','Mech Room','Helipad','Exhaust'],
}

/* ══════════════════════════════════════════════════════════
   3-D BUILDING CANVAS — isometric projection + smoke/fog
══════════════════════════════════════════════════════════ */
function Building3D({ personnel, selectedId, onSelect, activeFloor }: any) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef    = useRef<number>()
  const t         = useRef(0)

  // Isometric helpers
  const ISO_X = 0.866   // cos(30°)
  const ISO_Y = 0.5     // sin(30°)
  const SCALE = 18
  const BW = 22, BD = 16   // building width / depth in units

  function iso(x: number, y: number, z: number, W: number, H: number) {
    const cx = W / 2, cy = H * 0.55
    return {
      px: cx + (x - y) * ISO_X * SCALE,
      py: cy + (x + y) * ISO_Y * SCALE - z * SCALE * 0.9,
    }
  }

  const draw = useCallback(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const W = canvas.width, H = canvas.height
    t.current += 0.018

    // ── Background ──
    ctx.fillStyle = '#010306'
    ctx.fillRect(0, 0, W, H)

    // Fine grid
    ctx.strokeStyle = 'rgba(0,255,255,0.03)'
    ctx.lineWidth = 0.5
    for (let i = 0; i < W; i += 28) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,H); ctx.stroke() }
    for (let i = 0; i < H; i += 28) { ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(W,i); ctx.stroke() }

    // ── Ground shadow ──
    const gp0 = iso(-BW/2 - 1, -BD/2 - 1, -0.3, W, H)
    const gp1 = iso( BW/2 + 1, -BD/2 - 1, -0.3, W, H)
    const gp2 = iso( BW/2 + 1,  BD/2 + 1, -0.3, W, H)
    const gp3 = iso(-BW/2 - 1,  BD/2 + 1, -0.3, W, H)
    ctx.beginPath()
    ctx.moveTo(gp0.px,gp0.py); ctx.lineTo(gp1.px,gp1.py)
    ctx.lineTo(gp2.px,gp2.py); ctx.lineTo(gp3.px,gp3.py)
    ctx.closePath()
    ctx.fillStyle = 'rgba(0,255,255,0.04)'
    ctx.fill()

    // ── Draw floors bottom → top ──
    const showFloor = (f: number) => activeFloor === 0 || activeFloor === f

    for (let fl = 1; fl <= FLOORS; fl++) {
      const z0 = (fl - 1) * FLOOR_H
      const z1 = z0 + FLOOR_H
      const isActive = activeFloor === fl
      const isDim    = activeFloor !== 0 && !isActive

      // Smoke density for this floor (0-1) from personnel on that floor
      const floorPersonnel = personnel.filter((p: Personnel) => p.floor === fl)
      const avgSmoke = floorPersonnel.length > 0
        ? floorPersonnel.reduce((a: number, p: Personnel) => a + p.smoke, 0) / floorPersonnel.length
        : 0.08

      // Corner points
      const tl0 = iso(-BW/2, -BD/2, z0, W, H)
      const tr0 = iso( BW/2, -BD/2, z0, W, H)
      const br0 = iso( BW/2,  BD/2, z0, W, H)
      const bl0 = iso(-BW/2,  BD/2, z0, W, H)
      const tl1 = iso(-BW/2, -BD/2, z1, W, H)
      const tr1 = iso( BW/2, -BD/2, z1, W, H)
      const br1 = iso( BW/2,  BD/2, z1, W, H)
      const bl1 = iso(-BW/2,  BD/2, z1, W, H)

      const baseAlpha = isDim ? 0.12 : 1.0

      // Left face (visible)
      ctx.beginPath()
      ctx.moveTo(tl0.px,tl0.py); ctx.lineTo(tl1.px,tl1.py)
      ctx.lineTo(bl1.px,bl1.py); ctx.lineTo(bl0.px,bl0.py)
      ctx.closePath()
      ctx.fillStyle = `rgba(2,15,28,${baseAlpha})`
      ctx.fill()
      // Smoke overlay left face
      if (avgSmoke > 0.1) {
        const smokeA = Math.min(avgSmoke * 0.55, 0.6) * baseAlpha
        ctx.fillStyle = `rgba(80,60,40,${smokeA})`
        ctx.fill()
      }
      ctx.strokeStyle = `rgba(0,255,255,${isDim ? 0.06 : 0.2})`
      ctx.lineWidth = 0.8; ctx.stroke()

      // Right face (visible)
      ctx.beginPath()
      ctx.moveTo(tr0.px,tr0.py); ctx.lineTo(tr1.px,tr1.py)
      ctx.lineTo(br1.px,br1.py); ctx.lineTo(br0.px,br0.py)
      ctx.closePath()
      ctx.fillStyle = `rgba(3,18,32,${baseAlpha})`
      ctx.fill()
      if (avgSmoke > 0.1) {
        const smokeA = Math.min(avgSmoke * 0.45, 0.5) * baseAlpha
        ctx.fillStyle = `rgba(70,50,30,${smokeA})`
        ctx.fill()
      }
      ctx.strokeStyle = `rgba(0,255,255,${isDim ? 0.06 : 0.18})`
      ctx.lineWidth = 0.8; ctx.stroke()

      // Top face
      ctx.beginPath()
      ctx.moveTo(tl1.px,tl1.py); ctx.lineTo(tr1.px,tr1.py)
      ctx.lineTo(br1.px,br1.py); ctx.lineTo(bl1.px,bl1.py)
      ctx.closePath()

      // Top face color: dim/danger based on smoke
      let topR = 4, topG = 22, topB = 38
      if (avgSmoke > 0.5) { topR = 40; topG = 20; topB = 10 }
      else if (avgSmoke > 0.25) { topR = 20; topG = 18; topB = 25 }
      ctx.fillStyle = `rgba(${topR},${topG},${topB},${baseAlpha})`
      ctx.fill()

      // Floor highlight for active
      if (isActive) {
        ctx.fillStyle = 'rgba(0,255,255,0.06)'
        ctx.fill()
      }
      ctx.strokeStyle = `rgba(0,255,255,${isDim ? 0.05 : isActive ? 0.5 : 0.22})`
      ctx.lineWidth = isActive ? 1.5 : 0.8; ctx.stroke()

      // ── Windows rows ──
      if (!isDim) {
        const winRows = 2, winCols = 5
        for (let wr = 0; wr < winRows; wr++) {
          for (let wc = 0; wc < winCols; wc++) {
            const wx = -BW/2 + 2 + wc * (BW - 4) / (winCols - 1)
            const wz = z0 + 0.6 + wr * 1.4
            const wLeft = iso(wx - 0.5, -BD/2, wz + 0.5, W, H)
            const wRight= iso(wx + 0.5, -BD/2, wz + 0.5, W, H)
            const wBot  = iso(wx,        -BD/2, wz,       W, H)
            const wTop  = iso(wx,        -BD/2, wz + 0.8, W, H)

            const lit = Math.sin(t.current * 1.5 + fl * 0.7 + wc * 0.9 + wr) > (avgSmoke > 0.7 ? 0.6 : -0.2)
            const winSmoke = Math.min(avgSmoke * 0.8, 0.9)

            ctx.beginPath()
            ctx.moveTo(wLeft.px,wBot.py+(wTop.py-wBot.py)*0.1)
            ctx.lineTo(wRight.px,wBot.py+(wTop.py-wBot.py)*0.1)
            ctx.lineTo(wRight.px,wTop.py)
            ctx.lineTo(wLeft.px,wTop.py)
            ctx.closePath()
            if (lit) {
              ctx.fillStyle = avgSmoke > 0.6
                ? `rgba(180,80,10,${0.5 - winSmoke*0.3})`
                : `rgba(60,200,180,${0.4 - winSmoke*0.3})`
            } else {
              ctx.fillStyle = `rgba(5,12,20,0.8)`
            }
            ctx.fill()
            ctx.strokeStyle = 'rgba(0,255,255,0.12)'
            ctx.lineWidth = 0.4; ctx.stroke()
          }
        }
        // Right face windows
        for (let wr = 0; wr < winRows; wr++) {
          for (let wc = 0; wc < 4; wc++) {
            const wy = -BD/2 + 2 + wc * (BD - 4) / 3
            const wz = z0 + 0.6 + wr * 1.4
            const w0 = iso(BW/2, wy - 0.4, wz + 0.7, W, H)
            const w1 = iso(BW/2, wy + 0.4, wz + 0.7, W, H)
            const w2 = iso(BW/2, wy + 0.4, wz + 0.1, W, H)
            const w3 = iso(BW/2, wy - 0.4, wz + 0.1, W, H)
            const lit2 = Math.sin(t.current * 1.2 + fl * 0.5 + wc * 1.1 + wr * 0.6) > (avgSmoke > 0.7 ? 0.5 : -0.3)
            ctx.beginPath()
            ctx.moveTo(w0.px,w0.py); ctx.lineTo(w1.px,w1.py)
            ctx.lineTo(w2.px,w2.py); ctx.lineTo(w3.px,w3.py)
            ctx.closePath()
            ctx.fillStyle = lit2
              ? avgSmoke > 0.6 ? `rgba(160,60,5,${0.45 - avgSmoke*0.25})` : `rgba(50,180,160,${0.38 - avgSmoke*0.2})`
              : `rgba(4,10,18,0.8)`
            ctx.fill()
            ctx.strokeStyle = 'rgba(0,255,255,0.1)'
            ctx.lineWidth = 0.4; ctx.stroke()
          }
        }
      }

      // ── Smoke / fog particles emanating from high-smoke floors ──
      if (avgSmoke > 0.4 && !isDim) {
        const numPuffs = Math.floor(avgSmoke * 8)
        for (let i = 0; i < numPuffs; i++) {
          const phase = t.current * 0.4 + i * 0.7 + fl * 0.3
          const sx = (Math.sin(phase * 1.3 + i) * BW * 0.4)
          const sy = (Math.cos(phase * 0.9 + i) * BD * 0.3)
          const sz = z1 + ((phase % 1.5) * 0.8)
          const sp = iso(sx, sy, sz, W, H)
          const puffR = (20 + avgSmoke * 40 + Math.sin(phase*2)*8) * SCALE / 80
          const puffA = Math.min(avgSmoke * 0.35, 0.4) * (1 - (phase % 1.5) / 1.5)
          const grad = ctx.createRadialGradient(sp.px, sp.py, 0, sp.px, sp.py, puffR)
          grad.addColorStop(0, `rgba(110,90,70,${puffA})`)
          grad.addColorStop(1, `rgba(60,50,40,0)`)
          ctx.beginPath()
          ctx.arc(sp.px, sp.py, puffR, 0, Math.PI * 2)
          ctx.fillStyle = grad; ctx.fill()
        }
      }

      // ── Floor label ──
      if (!isDim || activeFloor === 0) {
        const labelPt = iso(-BW/2 - 0.5, 0, z0 + FLOOR_H/2, W, H)
        ctx.fillStyle = `rgba(0,255,255,${isDim ? 0.15 : 0.55})`
        ctx.font = `${isActive ? 'bold ' : ''}9px Share Tech Mono`
        ctx.textAlign = 'right'
        ctx.fillText(`F${fl}`, labelPt.px - 4, labelPt.py + 3)
        ctx.textAlign = 'left'
      }
    }

    // ── Antenna on top ──
    const antBase = iso(0, 0, FLOORS * FLOOR_H, W, H)
    const antTop  = iso(0, 0, FLOORS * FLOOR_H + 3, W, H)
    ctx.strokeStyle = 'rgba(0,255,255,0.4)'
    ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.moveTo(antBase.px,antBase.py); ctx.lineTo(antTop.px,antTop.py); ctx.stroke()
    const blinkOn = Math.sin(t.current * 6) > 0
    ctx.beginPath(); ctx.arc(antTop.px, antTop.py, 3, 0, Math.PI*2)
    ctx.fillStyle = blinkOn ? '#ff0033' : '#330000'; ctx.fill()

    // ── Personnel markers ──
    const visPersonnel = personnel.filter((p: Personnel) => activeFloor === 0 || p.floor === activeFloor)

    // Signal lines
    visPersonnel.forEach((p: Personnel, i: number) => {
      const pp = iso(p.x / SCALE * 4, p.y / SCALE * 4, (p.floor - 1) * FLOOR_H + FLOOR_H * 0.6, W, H)
      visPersonnel.forEach((q: Personnel, j: number) => {
        if (j <= i || Math.abs(p.floor - q.floor) > 1) return
        const qp = iso(q.x / SCALE * 4, q.y / SCALE * 4, (q.floor - 1) * FLOOR_H + FLOOR_H * 0.6, W, H)
        const d = Math.hypot(pp.px - qp.px, pp.py - qp.py)
        if (d < 160) {
          ctx.beginPath(); ctx.moveTo(pp.px,pp.py); ctx.lineTo(qp.px,qp.py)
          ctx.strokeStyle = `rgba(0,255,255,${(1-d/160)*0.18})`
          ctx.lineWidth = 0.6; ctx.stroke()
        }
      })
    })

    // Personnel dots
    visPersonnel.forEach((p: Personnel) => {
      const pz = (p.floor - 1) * FLOOR_H + FLOOR_H * 0.6
      const pp = iso(p.x / SCALE * 4, p.y / SCALE * 4, pz, W, H)
      const isSel  = p.id === selectedId
      const pulse  = Math.sin(t.current * 3 + p.id) * 0.5 + 0.5
      const col    = statusColor(p.status)
      const smokeObscure = p.smoke > 0.6
      const dotAlpha = smokeObscure ? 0.55 : 1

      // Vertical line down to floor
      const floorPt = iso(p.x / SCALE * 4, p.y / SCALE * 4, (p.floor - 1) * FLOOR_H, W, H)
      ctx.beginPath(); ctx.moveTo(pp.px,pp.py); ctx.lineTo(floorPt.px,floorPt.py)
      ctx.strokeStyle = `${col}40`; ctx.lineWidth = 0.8; ctx.stroke()
      ctx.beginPath(); ctx.arc(floorPt.px, floorPt.py, 2, 0, Math.PI*2)
      ctx.fillStyle = `${col}60`; ctx.fill()

      // Outer pulse ring
      if (p.status !== 'safe') {
        const ringR = (isSel ? 18 : 13) + pulse * 7
        ctx.beginPath(); ctx.arc(pp.px, pp.py, ringR, 0, Math.PI*2)
        ctx.strokeStyle = `${col}${Math.floor((0.35 - pulse*0.25)*255).toString(16).padStart(2,'0')}`
        ctx.lineWidth = isSel ? 2 : 1; ctx.stroke()
      }

      // Smoke haze around dot
      if (smokeObscure) {
        const haze = ctx.createRadialGradient(pp.px,pp.py,2,pp.px,pp.py,20)
        haze.addColorStop(0, `rgba(100,80,50,${p.smoke*0.4})`)
        haze.addColorStop(1, 'rgba(60,50,30,0)')
        ctx.beginPath(); ctx.arc(pp.px,pp.py,20,0,Math.PI*2)
        ctx.fillStyle = haze; ctx.fill()
      }

      // Main dot
      ctx.globalAlpha = dotAlpha
      ctx.beginPath(); ctx.arc(pp.px,pp.py,isSel?9:7,0,Math.PI*2)
      ctx.fillStyle = col; ctx.fill()
      if (isSel) { ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.stroke() }
      ctx.globalAlpha = 1

      // Label — show behind smoke too, just dimmer
      ctx.fillStyle = isSel ? '#ffffff' : col
      ctx.globalAlpha = smokeObscure ? 0.5 : 0.9
      ctx.font = `${isSel ? 'bold ' : ''}9px Share Tech Mono`
      ctx.fillText(p.name, pp.px + 11, pp.py - 6)
      ctx.fillStyle = 'rgba(160,200,224,0.7)'
      ctx.font = '8px Share Tech Mono'
      ctx.fillText(`F${p.floor}|O₂${p.o2.toFixed(0)}%`, pp.px + 11, pp.py + 5)
      ctx.globalAlpha = 1
    })

    // ── Legend ──
    const legends = [
      { col:'#00ff88', label:'SAFE' },
      { col:'#ff6600', label:'WARN' },
      { col:'#ff0033', label:'DANGER' },
    ]
    legends.forEach((l, i) => {
      ctx.beginPath(); ctx.arc(14, 18 + i*16, 5, 0, Math.PI*2)
      ctx.fillStyle = l.col; ctx.fill()
      ctx.fillStyle = l.col; ctx.font = '9px Share Tech Mono'
      ctx.fillText(l.label, 24, 22 + i*16)
    })

    // ── LIVE badge ──
    const lp = Math.sin(t.current * 5) > 0
    ctx.beginPath(); ctx.arc(W-50,14,4,0,Math.PI*2)
    ctx.fillStyle = lp ? '#00ff88' : '#003311'; ctx.fill()
    ctx.fillStyle = '#00ff88'; ctx.font = '9px Share Tech Mono'
    ctx.fillText('LIVE', W-42, 18)

    rafRef.current = requestAnimationFrame(draw)
  }, [personnel, selectedId, activeFloor])

  useEffect(() => {
    rafRef.current = requestAnimationFrame(draw)
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [draw])

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const mx = (e.clientX - rect.left) * (canvas.width  / rect.width)
    const my = (e.clientY - rect.top)  * (canvas.height / rect.height)
    const W = canvas.width, H = canvas.height
    const vis = personnel.filter((p: Personnel) => activeFloor === 0 || p.floor === activeFloor)
    for (const p of vis) {
      const pz = (p.floor - 1) * FLOOR_H + FLOOR_H * 0.6
      const ISO_Xc = 0.866, ISO_Yc = 0.5, cx = W/2, cy = H*0.55, sc = SCALE
      const px2 = p.x / SCALE * 4, py2 = p.y / SCALE * 4
      const ppx = cx + (px2 - py2) * ISO_Xc * sc
      const ppy = cy + (px2 + py2) * ISO_Yc * sc - pz * sc * 0.9
      if (Math.hypot(mx - ppx, my - ppy) < 16) { onSelect(p.id); return }
    }
    onSelect(null)
  }

  return (
    <canvas
      ref={canvasRef}
      width={680} height={520}
      onClick={handleClick}
      className="w-full h-full cursor-crosshair"
    />
  )
}

/* ══════════════════════════════════════════════════════════
   ADD PERSONNEL MODAL
══════════════════════════════════════════════════════════ */
function AddPersonnelModal({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [form, setForm] = useState({ name:'', role:'Firefighter', badge:'', floor:'1', zone:'Lobby' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const submit = async () => {
    if (!form.name.trim() || !form.badge.trim()) { setError('Name and Badge ID are required.'); return }
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/add-personnel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      }).then(r => r.json())
      if (res.success) {
        setSuccess(true)
        setTimeout(() => { onAdded(); onClose() }, 1200)
      } else {
        setError(res.error || 'Failed to add personnel.')
      }
    } catch { setError('Network error.') }
    setLoading(false)
  }

  const zones = FLOOR_ZONES[parseInt(form.floor)] || FLOOR_ZONES[1]

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="panel modal-anim" style={{ width: 420, border:'1px solid rgba(0,255,255,0.4)', boxShadow:'0 0 40px rgba(0,255,255,0.15)' }}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b" style={{ borderColor:'rgba(0,255,255,0.15)' }}>
          <div>
            <div style={{ fontFamily:"'Orbitron',sans-serif", color:'#00ffff', fontSize:13, letterSpacing:'0.2em' }}>
              ◈ REGISTER PERSONNEL
            </div>
            <div className="text-xs mt-0.5 opacity-40">Add new unit to tracking system</div>
          </div>
          <button onClick={onClose} className="btn-cyber px-2 py-1 text-xs btn-danger">✕</button>
        </div>

        {/* Form */}
        <div className="p-4 space-y-3">
          {success ? (
            <div className="text-center py-8">
              <div style={{ color:'#00ff88', fontFamily:"'Orbitron',sans-serif", fontSize:14 }}>✓ UNIT REGISTERED</div>
              <div className="text-xs opacity-50 mt-2">Deploying to tracking grid…</div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs opacity-50 mb-1" style={{ fontFamily:"'Orbitron',sans-serif", fontSize:8, letterSpacing:'0.15em' }}>UNIT NAME *</div>
                  <input className="cyber-input" placeholder="e.g. PAPA-16" value={form.name}
                    onChange={e => set('name', e.target.value)} />
                </div>
                <div>
                  <div className="text-xs opacity-50 mb-1" style={{ fontFamily:"'Orbitron',sans-serif", fontSize:8, letterSpacing:'0.15em' }}>BADGE ID *</div>
                  <input className="cyber-input" placeholder="e.g. FF-016" value={form.badge}
                    onChange={e => set('badge', e.target.value)} />
                </div>
              </div>

              <div>
                <div className="text-xs opacity-50 mb-1" style={{ fontFamily:"'Orbitron',sans-serif", fontSize:8, letterSpacing:'0.15em' }}>ROLE</div>
                <select className="cyber-select" value={form.role} onChange={e => set('role', e.target.value)}>
                  {['Firefighter','Paramedic','Medic','Commander','Civilian','Engineer','K9 Handler'].map(r =>
                    <option key={r}>{r}</option>
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs opacity-50 mb-1" style={{ fontFamily:"'Orbitron',sans-serif", fontSize:8, letterSpacing:'0.15em' }}>FLOOR</div>
                  <select className="cyber-select" value={form.floor}
                    onChange={e => { set('floor', e.target.value); set('zone', FLOOR_ZONES[parseInt(e.target.value)][0]) }}>
                    {[1,2,3,4,5,6].map(f => <option key={f} value={f}>Floor {f}</option>)}
                  </select>
                </div>
                <div>
                  <div className="text-xs opacity-50 mb-1" style={{ fontFamily:"'Orbitron',sans-serif", fontSize:8, letterSpacing:'0.15em' }}>ZONE</div>
                  <select className="cyber-select" value={form.zone} onChange={e => set('zone', e.target.value)}>
                    {zones.map(z => <option key={z}>{z}</option>)}
                  </select>
                </div>
              </div>

              {error && (
                <div className="text-xs p-2 panel" style={{ color:'#ff0033', borderColor:'rgba(255,0,51,0.3)' }}>
                  ⚠ {error}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button onClick={onClose} className="btn-cyber flex-1 btn-danger text-xs py-2">CANCEL</button>
                <button onClick={submit} disabled={loading} className="btn-cyber flex-1 btn-safe text-xs py-2">
                  {loading ? 'REGISTERING…' : '+ DEPLOY UNIT'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════
   PERSONNEL CARD
══════════════════════════════════════════════════════════ */
function PersonnelCard({ p, isSelected, onClick, pred }: any) {
  const col = statusColor(p.status)
  const rs  = pred?.score ?? 0
  return (
    <div onClick={onClick} className="panel p-2 cursor-pointer mb-1.5"
      style={{ borderLeftWidth:3, borderLeftColor:col, borderColor: isSelected ? col : undefined,
               boxShadow: isSelected ? `0 0 14px ${col}44` : undefined }}>
      <div className="flex justify-between items-center">
        <div>
          <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:10, color:col, fontWeight:700 }}>{p.name}</div>
          <div className="text-xs opacity-50">{p.role} · F{p.floor} · {p.zone}</div>
        </div>
        <span className={`tag tag-${p.status === 'danger' ? 'danger' : p.status === 'warn' ? 'warn' : 'safe'}`}>
          {p.status.toUpperCase()}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1 mt-1.5">
        {[
          { l:'O₂',   v:`${p.o2.toFixed(0)}%`,           bad: p.o2 < 90 },
          { l:'HR',   v:`${p.heartRate}`,                  bad: p.heartRate > 140 },
          { l:'SMOK', v:`${(p.smoke*100).toFixed(0)}%`,   bad: p.smoke > 0.7 },
          { l:'TEMP', v:`${p.temp.toFixed(0)}°`,           bad: p.temp > 50 },
        ].map(m => (
          <div key={m.l} className="text-center">
            <div style={{ fontSize:8, opacity:.45 }}>{m.l}</div>
            <div style={{ fontSize:10, fontWeight:700, color: m.bad ? '#ff0033' : '#7ab0c8' }}>{m.v}</div>
          </div>
        ))}
      </div>
      {rs > 0 && (
        <div className="flex items-center gap-1.5 mt-1.5">
          <div style={{ fontSize:8, opacity:.4, flexShrink:0 }}>RISK</div>
          <div className="flex-1 h-1 rounded" style={{ background:'#0a1a24' }}>
            <div className="h-1 rounded" style={{ width:`${rs}%`,
              background: rs>60 ? '#ff0033' : rs>35 ? '#ff6600' : '#00ff88',
              transition:'width .5s' }} />
          </div>
          <div style={{ fontSize:9, color: rs>60?'#ff0033':rs>35?'#ff6600':'#00ff88', flexShrink:0 }}>{rs}</div>
        </div>
      )}
    </div>
  )
}

/* ══════════════════════════════════════════════════════════
   ALERT FEED — scrollable, all alerts, live rotating
══════════════════════════════════════════════════════════ */
function AlertFeed({ alerts }: { alerts: Alert[] }) {
  const iconMap: Record<string,string> = {
    SOS:'🆘', LOW_O2:'💨', HIGH_TEMP:'🔥', SMOKE:'🌫', SIGNAL_LOST:'📡',
    HIGH_HR:'❤️', EVACUATION:'🚨', SYSTEM:'⚙️',
  }
  return (
    <div style={{ maxHeight:260, overflowY:'auto' }} className="space-y-1 pr-1">
      {alerts.map((a, idx) => (
        <div key={`${a.id}-${idx}`} className="alert-anim flex gap-2 p-1.5 panel text-xs"
          style={{ borderLeftWidth:2, borderLeftColor: severityColor(a.severity),
                   animationDelay:`${idx*0.04}s` }}>
          <span style={{ flexShrink:0, fontSize:11 }}>{iconMap[a.type] ?? '⚠'}</span>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-center gap-1 mb-0.5">
              <span style={{ fontFamily:"'Orbitron',sans-serif", fontSize:8, color: severityColor(a.severity) }}>
                {a.type}
              </span>
              <span style={{ fontSize:8, opacity:.4, flexShrink:0 }}>{timeAgo(a.time)}</span>
            </div>
            <div style={{ opacity:.8, lineHeight:1.4, fontSize:10 }}>{a.message}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ══════════════════════════════════════════════════════════
   AI PANEL
══════════════════════════════════════════════════════════ */
function AIPanel({ preds, loading, onRun }: { preds: Pred[]; loading: boolean; onRun: () => void }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:9, color:'#00ffff', letterSpacing:'.2em' }}>
          ◈ GUARDIAN-AI
        </div>
        {loading && <span style={{ fontSize:9, opacity:.5 }}>COMPUTING<span className="cursor-blink">_</span></span>}
      </div>
      <div style={{ maxHeight:200, overflowY:'auto' }} className="space-y-1.5 mb-2 pr-1">
        {preds.slice(0,8).map(p => (
          <div key={p.id} className="panel p-2"
            style={{ borderLeftWidth:2, borderLeftColor: p.score>=75?'#ff0033':p.score>=55?'#ff6600':p.score>=35?'#ffcc00':'#00ff88' }}>
            <div className="flex justify-between mb-0.5">
              <span style={{ fontFamily:"'Orbitron',sans-serif", fontSize:9, color:'#a0c8e0' }}>{p.name}</span>
              <span style={{ fontSize:9, fontWeight:700, color: p.score>=75?'#ff0033':p.score>=55?'#ff6600':'#ffcc00' }}>
                {p.score}/100
              </span>
            </div>
            <div style={{ fontSize:8, color:'#ff6600', fontStyle:'italic' }}>{p.recommendation}</div>
            {p.factors.slice(0,1).map((f,i) => (
              <div key={i} style={{ fontSize:8, opacity:.5 }}>→ {f}</div>
            ))}
          </div>
        ))}
      </div>
      <button onClick={onRun} disabled={loading} className="btn-cyber w-full text-xs py-1.5">
        ↻ REFRESH AI ANALYSIS
      </button>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════
   MAIN DASHBOARD
══════════════════════════════════════════════════════════ */
export default function Dashboard() {
  const [personnel, setPersonnel] = useState<Personnel[]>([])
  const [alerts,    setAlerts]    = useState<Alert[]>([])
  const [preds,     setPreds]     = useState<Pred[]>([])
  const [selectedId, setSelectedId] = useState<number|null>(null)
  const [activeFloor, setActiveFloor] = useState(0)
  const [aiLoading, setAiLoading] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [boot, setBoot] = useState(false)
  const [bootText, setBootText] = useState('')
  const [clock, setClock] = useState('')
  const tickRef = useRef(0)

  // Boot
  useEffect(() => {
    const lines = [
      '> GUARDIAN-X v3.1.0 BOOT SEQUENCE...',
      '> Loading UWB anchor array [24/24 nodes]...',
      '> Initialising isometric 3D render engine...',
      '> Connecting MySQL backend — pool: 10 connections...',
      '> Loading AI risk model GUARDIAN-AI v3.1.0...',
      '> Calibrating smoke/gas sensor fusion layer...',
      '> IMU dead-reckoning module ONLINE...',
      '> Camera feed overlay ACTIVE [18/20 cameras]...',
      `> ${15} personnel loaded — tracking grid live.`,
      '> All systems NOMINAL. READY.',
    ]
    let i = 0
    const iv = setInterval(() => {
      if (i < lines.length) { setBootText(p => p + '\n' + lines[i++]) }
      else { clearInterval(iv); setTimeout(() => setBoot(true), 500) }
    }, 250)
    return () => clearInterval(iv)
  }, [])

  // Clock
  useEffect(() => {
    const iv = setInterval(() => setClock(new Date().toLocaleTimeString()), 1000)
    return () => clearInterval(iv)
  }, [])

  const fetchAll = useCallback(async () => {
    const [pRes, aRes] = await Promise.all([
      fetch('/api/personnel').then(r=>r.json()).catch(()=>({success:false})),
      fetch('/api/alerts').then(r=>r.json()).catch(()=>({success:false})),
    ])
    if (pRes.success) setPersonnel(pRes.data)
    if (aRes.success) setAlerts(aRes.data)
  }, [])

  const runAI = useCallback(async (data: Personnel[]) => {
    if (!data.length) return
    setAiLoading(true)
    const res = await fetch('/api/ai-predict', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ personnelData: data }),
    }).then(r=>r.json()).catch(()=>({success:false}))
    if (res.success) setPreds(res.predictions)
    setAiLoading(false)
  }, [])

  useEffect(() => {
    if (!boot) return
    fetchAll()
    const iv = setInterval(() => {
      fetchAll()
      if (++tickRef.current % 5 === 0) runAI(personnel)
    }, 3000)
    return () => clearInterval(iv)
  }, [boot])

  useEffect(() => { if (personnel.length) runAI(personnel) }, [personnel.length])

  const selected   = personnel.find(p => p.id === selectedId)
  const critCount  = personnel.filter(p => p.status === 'danger').length
  const warnCount  = personnel.filter(p => p.status === 'warn').length
  const predMap    = Object.fromEntries(preds.map(p => [p.id, p]))
  const critAlerts = alerts.filter(a => a.severity === 'critical').length

  /* ── BOOT SCREEN ── */
  if (!boot) return (
    <div className="min-h-screen grid-bg flex items-center justify-center">
      <div className="panel p-8 neon-border" style={{ width: 480 }}>
        <div style={{ fontFamily:"'Orbitron',sans-serif", color:'#00ffff', fontSize:22, letterSpacing:'.2em', marginBottom:20 }}>
          GUARDIAN-X
        </div>
        <pre className="terminal-text text-xs" style={{ minHeight:170, whiteSpace:'pre-wrap' }}>
          {bootText}<span className="cursor-blink">_</span>
        </pre>
      </div>
    </div>
  )

  /* ── MAIN DASHBOARD ── */
  return (
    <div className="min-h-screen grid-bg p-2" style={{ fontFamily:"'Share Tech Mono',monospace" }}>

      {showAdd && <AddPersonnelModal onClose={() => setShowAdd(false)} onAdded={fetchAll} />}

      {/* HEADER */}
      <div className="flex items-center justify-between mb-2 panel px-4 py-2">
        <div style={{ fontFamily:"'Orbitron',sans-serif" }}>
          <div className="glitch-text text-xl font-black tracking-widest" data-text="GUARDIAN-X" style={{ color:'#00ffff' }}>
            GUARDIAN-X
          </div>
          <div style={{ fontSize:9, color:'#00ffff', opacity:.45, letterSpacing:'.3em', marginTop:2 }}>
            EMERGENCY 3D TRACKING SYSTEM v3.1.0
          </div>
        </div>

        <div className="flex items-center gap-3">
          {critCount>0 && (
            <div className="panel panel-danger px-3 py-1 flex items-center gap-2"
              style={{ fontFamily:"'Orbitron',sans-serif", fontSize:10, color:'#ff0033' }}>
              🆘 {critCount} CRITICAL UNITS
            </div>
          )}
          <div className="flex gap-3 text-xs opacity-60">
            <span><span className="status-dot safe mr-1"/>SAFE:{personnel.filter(p=>p.status==='safe').length}</span>
            <span><span className="status-dot warn mr-1"/>WARN:{warnCount}</span>
            <span><span className="status-dot danger mr-1"/>CRIT:{critCount}</span>
          </div>
          <div style={{ fontSize:10, opacity:.4 }}>{clock}</div>
          <button onClick={() => setShowAdd(true)} className="btn-cyber btn-safe text-xs px-3 py-1.5">
            + ADD UNIT
          </button>
        </div>
      </div>

      {/* FLOOR TABS */}
      <div className="flex gap-1 mb-2 items-center">
        {[{ id:0,label:'ALL FLOORS'},{id:1,label:'F1'},{id:2,label:'F2'},{id:3,label:'F3'},{id:4,label:'F4'},{id:5,label:'F5'},{id:6,label:'F6'}]
          .map(f => (
          <button key={f.id} onClick={() => setActiveFloor(f.id)} className="btn-cyber text-xs px-2 py-1"
            style={{ background: activeFloor===f.id?'rgba(0,255,255,0.12)':'',
                     borderColor: activeFloor===f.id?'#00ffff':'rgba(0,255,255,0.25)' }}>
            {f.label}
          </button>
        ))}
        <div className="ml-auto text-xs opacity-30">UWB+IMU+CAM FUSION | 3s REFRESH | {personnel.length} UNITS</div>
      </div>

      {/* MAIN GRID */}
      <div className="grid gap-2" style={{ gridTemplateColumns:'260px 1fr 260px' }}>

        {/* ── LEFT: PERSONNEL LIST ── */}
        <div className="panel p-2">
          <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:9, color:'#00ffff', letterSpacing:'.2em' }} className="mb-2">
            ◈ PERSONNEL [{personnel.length}]
          </div>
          <div style={{ maxHeight:'calc(100vh - 160px)', overflowY:'auto' }} className="pr-1 space-y-0">
            {personnel
              .filter(p => activeFloor===0 || p.floor===activeFloor)
              .sort((a,b) => {
                const rank = (s:string) => s==='danger'?0:s==='warn'?1:2
                return rank(a.status)-rank(b.status)
              })
              .map(p => (
              <PersonnelCard key={p.id} p={p}
                isSelected={selectedId===p.id}
                onClick={() => setSelectedId(selectedId===p.id?null:p.id)}
                pred={predMap[p.id]} />
            ))}
          </div>
        </div>

        {/* ── CENTER: 3D BUILDING ── */}
        <div className="flex flex-col gap-2">
          <div className="panel flex-1" style={{ minHeight:520, borderColor:'rgba(0,255,255,0.2)', overflow:'hidden' }}>
            <Building3DScene personnel={personnel} selectedId={selectedId}
              onSelect={setSelectedId} activeFloor={activeFloor} />
          </div>

          {/* SELECTED UNIT DETAIL */}
          {selected && (
            <div className="panel p-3 panel-danger slide-up">
              <div className="flex justify-between items-center mb-2">
                <div style={{ fontFamily:"'Orbitron',sans-serif", color:'#00ffff', fontSize:11 }}>
                  ◈ UNIT: {selected.name} — {selected.role}
                </div>
                <button onClick={() => setSelectedId(null)} className="btn-cyber btn-danger text-xs px-2 py-0.5">✕</button>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {[
                  { l:'POSITION', v:`X${selected.x.toFixed(1)} Y${selected.y.toFixed(1)} F${selected.floor}` },
                  { l:'OXYGEN',    v:`${selected.o2.toFixed(1)}%`,            bad:selected.o2<90 },
                  { l:'HEART RATE',v:`${selected.heartRate} BPM`,             bad:selected.heartRate>140 },
                  { l:'SMOKE EXP', v:`${(selected.smoke*100).toFixed(0)}%`,   bad:selected.smoke>0.7 },
                  { l:'TEMP',      v:`${selected.temp.toFixed(1)}°C`,         bad:selected.temp>50 },
                ].map(m => (
                  <div key={m.l} className="text-center panel p-1.5">
                    <div style={{ fontSize:8, opacity:.45, letterSpacing:'.08em' }}>{m.l}</div>
                    <div style={{ fontSize:11, fontWeight:700, marginTop:2,
                      color:(m as any).bad?'#ff0033':'#00ffff' }}>{m.v}</div>
                  </div>
                ))}
              </div>
              {predMap[selected.id] && (
                <div className="mt-2 p-2 panel text-xs" style={{ borderColor:'rgba(255,102,0,0.35)' }}>
                  <span style={{ color:'#ff6600', fontFamily:"'Orbitron',sans-serif", fontSize:8 }}>AI ASSESSMENT: </span>
                  <span style={{ color:'#a0c8e0' }}>{predMap[selected.id].recommendation}</span>
                  <div className="mt-1 opacity-50" style={{ fontSize:9 }}>
                    Risk score: {predMap[selected.id].score}/100 · Badge: {selected.badge} · Zone: {selected.zone}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── RIGHT: ALERTS + AI + STATUS ── */}
        <div className="flex flex-col gap-2">

          {/* ALERTS */}
          <div className="panel p-2">
            <div className="flex items-center justify-between mb-2">
              <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:9, color:'#ff0033', letterSpacing:'.2em' }}>
                ◈ ALERT FEED
              </div>
              <span className="tag tag-danger">{critAlerts} CRITICAL</span>
            </div>
            <AlertFeed alerts={alerts} />
          </div>

          {/* AI */}
          <div className="panel p-2">
            <AIPanel preds={preds} loading={aiLoading} onRun={() => runAI(personnel)} />
          </div>

          {/* SYSTEM STATUS */}
          <div className="panel p-2">
            <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:9, color:'#00ffff', letterSpacing:'.2em' }} className="mb-2">
              ◈ SYSTEM STATUS
            </div>
            {[
              { l:'UWB ANCHORS',    v:'24/24 ONLINE', ok:true },
              { l:'CAMERAS',        v:'18/20 ACTIVE', ok:true },
              { l:'MySQL DB',       v:'CONNECTED',    ok:true },
              { l:'AI MODEL',       v:'v3.1.0 LOADED',ok:true },
              { l:'SMOKE SENSORS',  v:'ALL ONLINE',   ok:true },
              { l:'SIGNAL COVER',   v:'94.2%',        ok:true },
              { l:'UWB F6-NW',      v:'OFFLINE',      ok:false },
            ].map(s => (
              <div key={s.l} className="flex justify-between text-xs py-0.5 border-b" style={{ borderColor:'#081828' }}>
                <span style={{ opacity:.45 }}>{s.l}</span>
                <span style={{ color: s.ok?'#00ff88':'#ff0033' }}>{s.v}</span>
              </div>
            ))}
          </div>

          {/* SMOKE MAP LEGEND */}
          <div className="panel p-2">
            <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:9, color:'#ff6600', letterSpacing:'.2em' }} className="mb-2">
              ◈ FLOOR SMOKE LEVELS
            </div>
            {[1,2,3,4,5,6].map(fl => {
              const fp = personnel.filter(p=>p.floor===fl)
              const avg = fp.length ? fp.reduce((a,p)=>a+p.smoke,0)/fp.length : 0.05
              const col = avg>0.7?'#ff0033':avg>0.4?'#ff6600':avg>0.2?'#ffcc00':'#00ff88'
              return (
                <div key={fl} className="flex items-center gap-2 mb-1">
                  <div style={{ fontSize:9, opacity:.5, width:16 }}>F{fl}</div>
                  <div className="flex-1 h-1.5 rounded" style={{ background:'#081828' }}>
                    <div className="h-1.5 rounded transition-all"
                      style={{ width:`${avg*100}%`, background:col }} />
                  </div>
                  <div style={{ fontSize:9, color:col, width:32, textAlign:'right' }}>{(avg*100).toFixed(0)}%</div>
                </div>
              )
            })}
          </div>

        </div>
      </div>
    </div>
  )
}
