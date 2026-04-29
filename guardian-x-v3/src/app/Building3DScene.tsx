'use client'
import { useRef, useMemo } from 'react'
import { Canvas, useFrame, ThreeEvent } from '@react-three/fiber'
import { OrbitControls, Html, Line } from '@react-three/drei'
import * as THREE from 'three'

/* ─── TYPES ─── */
interface Personnel {
  id: number; name: string; role: string; badge: string;
  x: number; y: number; floor: number;
  status: string; heartRate: number; o2: number; smoke: number; temp: number;
  lastSeen: number; zone: string;
}

interface Building3DSceneProps {
  personnel: Personnel[];
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  activeFloor: number;
}

const FLOORS = 6
const FLOOR_HEIGHT = 2.5
const BUILDING_W = 12
const BUILDING_D = 8

const statusColor = (s: string) =>
  s === 'danger' ? '#ff0033' : s === 'warn' ? '#ff6600' : '#00ff88'

/* ═══════════════════════════════════════
   SINGLE FLOOR BOX
═══════════════════════════════════════ */
function FloorBox({ floorNum, isActive, isDim, avgSmoke }: {
  floorNum: number; isActive: boolean; isDim: boolean; avgSmoke: number;
}) {
  const y = (floorNum - 1) * FLOOR_HEIGHT

  const smokeHue = Math.min(avgSmoke, 1)
  const baseOpacity = isDim ? 0.05 : 0.15 + smokeHue * 0.15
  const edgeOpacity = isDim ? 0.08 : isActive ? 0.8 : 0.3

  const color = useMemo(() => {
    if (avgSmoke > 0.6) return new THREE.Color(0.3, 0.08, 0.02)
    if (avgSmoke > 0.3) return new THREE.Color(0.1, 0.08, 0.12)
    return new THREE.Color(0.01, 0.06, 0.12)
  }, [avgSmoke])

  const edgeColor = useMemo(() => {
    if (isActive) return '#00ffff'
    if (avgSmoke > 0.6) return '#ff4c00'
    return '#00b3cc'
  }, [isActive, avgSmoke])

  const geo = useMemo(() => new THREE.BoxGeometry(BUILDING_W, FLOOR_HEIGHT, BUILDING_D), [])
  const edges = useMemo(() => new THREE.EdgesGeometry(geo), [geo])

  return (
    <group position={[0, y + FLOOR_HEIGHT / 2, 0]}>
      <mesh geometry={geo}>
        <meshStandardMaterial
          color={color}
          transparent
          opacity={baseOpacity}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={edgeColor} transparent opacity={edgeOpacity} />
      </lineSegments>
    </group>
  )
}

/* ═══════════════════════════════════════
   FLOOR SLAB
═══════════════════════════════════════ */
function FloorSlab({ floorNum, isActive, isDim }: {
  floorNum: number; isActive: boolean; isDim: boolean;
}) {
  const y = (floorNum - 1) * FLOOR_HEIGHT
  return (
    <mesh position={[0, y + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[BUILDING_W, BUILDING_D]} />
      <meshStandardMaterial
        color={isActive ? new THREE.Color(0, 0.15, 0.2) : new THREE.Color(0.02, 0.05, 0.08)}
        transparent
        opacity={isDim ? 0.05 : 0.3}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  )
}

/* ═══════════════════════════════════════
   WINDOWS on one face
═══════════════════════════════════════ */
function WindowRow({ floorNum, isDim, avgSmoke, face }: {
  floorNum: number; isDim: boolean; avgSmoke: number; face: 'front' | 'back' | 'left' | 'right';
}) {
  const ref = useRef<THREE.Group>(null)
  const y = (floorNum - 1) * FLOOR_HEIGHT

  const cols = face === 'front' || face === 'back' ? 5 : 3
  const width = face === 'front' || face === 'back' ? BUILDING_W : BUILDING_D
  const winW = 0.8
  const winH = 1.0
  const spacing = (width - 2) / Math.max(cols - 1, 1)

  useFrame(({ clock }) => {
    if (!ref.current || isDim) return
    ref.current.children.forEach((child, i) => {
      if (child instanceof THREE.Mesh) {
        const mat = child.material as THREE.MeshStandardMaterial
        const flickerVal = Math.sin(clock.elapsedTime * 1.5 + floorNum * 0.7 + i * 0.9)
        const lit = flickerVal > (avgSmoke > 0.7 ? 0.6 : -0.2)
        if (lit) {
          const c = avgSmoke > 0.6
            ? new THREE.Color(0.7, 0.3, 0.04)
            : new THREE.Color(0.15, 0.75, 0.65)
          mat.emissive.copy(c)
          mat.emissiveIntensity = 0.6 - avgSmoke * 0.3
        } else {
          mat.emissive.set(0x000000)
          mat.emissiveIntensity = 0
        }
      }
    })
  })

  const windows = useMemo(() => {
    const arr = []
    for (let i = 0; i < cols; i++) {
      const offset = -width / 2 + 1 + i * spacing
      let pos: [number, number, number] = [0, 0, 0]
      let rot: [number, number, number] = [0, 0, 0]

      if (face === 'front') { pos = [offset, y + FLOOR_HEIGHT * 0.5, BUILDING_D / 2 + 0.01]; rot = [0, 0, 0] }
      else if (face === 'back') { pos = [offset, y + FLOOR_HEIGHT * 0.5, -BUILDING_D / 2 - 0.01]; rot = [0, Math.PI, 0] }
      else if (face === 'right') { pos = [BUILDING_W / 2 + 0.01, y + FLOOR_HEIGHT * 0.5, offset]; rot = [0, Math.PI / 2, 0] }
      else { pos = [-BUILDING_W / 2 - 0.01, y + FLOOR_HEIGHT * 0.5, offset]; rot = [0, -Math.PI / 2, 0] }

      arr.push({ pos, rot, key: `${face}-${floorNum}-${i}` })
    }
    return arr
  }, [floorNum, face, cols, width, spacing, y])

  if (isDim) return null

  return (
    <group ref={ref}>
      {windows.map(w => (
        <mesh key={w.key} position={w.pos} rotation={w.rot}>
          <planeGeometry args={[winW, winH]} />
          <meshStandardMaterial
            color={new THREE.Color(0.02, 0.05, 0.08)}
            transparent opacity={0.9}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  )
}

/* ═══════════════════════════════════════
   SMOKE PARTICLES
═══════════════════════════════════════ */
function SmokeParticles({ floorNum, avgSmoke, isDim }: {
  floorNum: number; avgSmoke: number; isDim: boolean;
}) {
  const ref = useRef<THREE.Points>(null)
  const count = Math.floor(avgSmoke * 30)
  const y = (floorNum - 1) * FLOOR_HEIGHT + FLOOR_HEIGHT

  const positions = useMemo(() => {
    const arr = new Float32Array(Math.max(count, 1) * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * BUILDING_W * 0.8
      arr[i * 3 + 1] = y + Math.random() * 2
      arr[i * 3 + 2] = (Math.random() - 0.5) * BUILDING_D * 0.8
    }
    return arr
  }, [count, y])

  useFrame(({ clock }) => {
    if (!ref.current) return
    const pos = ref.current.geometry.attributes.position
    if (!pos) return
    for (let i = 0; i < count; i++) {
      const idx = i * 3
        ; (pos.array as Float32Array)[idx + 1] += Math.sin(clock.elapsedTime + i) * 0.005
        ; (pos.array as Float32Array)[idx] += Math.cos(clock.elapsedTime * 0.5 + i * 0.3) * 0.003
    }
    pos.needsUpdate = true
  })

  if (avgSmoke < 0.3 || isDim || count === 0) return null

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
          count={count}
        />
      </bufferGeometry>
      <pointsMaterial
        color={new THREE.Color(0.5, 0.35, 0.2)}
        size={0.3}
        transparent
        opacity={Math.min(avgSmoke * 0.5, 0.5)}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  )
}

/* ═══════════════════════════════════════
   PERSONNEL DOT
═══════════════════════════════════════ */
function PersonnelDot({ p, isSelected, onClick }: {
  p: Personnel; isSelected: boolean; onClick: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null)
  const ringRef = useRef<THREE.Mesh>(null)
  const col = statusColor(p.status)

  const pY = (p.floor - 1) * FLOOR_HEIGHT + FLOOR_HEIGHT * 0.4
  const pX = (p.x / 18) * (BUILDING_W / 2 - 1)
  const pZ = (p.y / 18) * (BUILDING_D / 2 - 1)

  useFrame(({ clock }) => {
    if (ref.current) {
      const scale = 1 + Math.sin(clock.elapsedTime * 3 + p.id) * 0.15
      ref.current.scale.setScalar(isSelected ? scale * 1.3 : scale)
    }
    if (ringRef.current && p.status !== 'safe') {
      const s = 1 + Math.sin(clock.elapsedTime * 2 + p.id) * 0.4
      ringRef.current.scale.setScalar(s)
      const mat = ringRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = 0.3 - Math.sin(clock.elapsedTime * 2 + p.id) * 0.15
    }
  })

  return (
    <group position={[pX, pY, pZ]}>
      {/* Vertical line to floor */}
      <Line
        points={[[0, 0, 0], [0, -FLOOR_HEIGHT * 0.4, 0]]}
        color={col}
        transparent
        opacity={0.25}
        lineWidth={1}
      />

      {/* Pulse ring for danger/warn */}
      {p.status !== 'safe' && (
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.4, 0.55, 32]} />
          <meshBasicMaterial color={col} transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}

      {/* Main sphere */}
      <mesh ref={ref} onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onClick() }}>
        <sphereGeometry args={[0.25, 16, 16]} />
        <meshStandardMaterial
          color={col}
          emissive={col}
          emissiveIntensity={isSelected ? 1.2 : 0.6}
          transparent
          opacity={p.smoke > 0.6 ? 0.6 : 1}
        />
      </mesh>

      {/* Selection ring */}
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.35, 0.45, 32]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Label */}
      <Html position={[0.5, 0.35, 0]} style={{ pointerEvents: 'none', whiteSpace: 'nowrap' }}>
        <div style={{ fontFamily: "'Share Tech Mono', monospace", textShadow: '0 0 4px #000, 0 0 8px #000' }}>
          <div style={{ fontSize: 10, fontWeight: isSelected ? 700 : 400, color: isSelected ? '#ffffff' : col }}>{p.name}</div>
          <div style={{ fontSize: 8, color: '#7ab0c8' }}>{`F${p.floor} O2:${p.o2.toFixed(0)}%`}</div>
        </div>
      </Html>
    </group>
  )
}

/* ═══════════════════════════════════════
   ANTENNA ON TOP
═══════════════════════════════════════ */
function Antenna() {
  const lightRef = useRef<THREE.Mesh>(null)
  const topY = FLOORS * FLOOR_HEIGHT + 1.5

  useFrame(({ clock }) => {
    if (lightRef.current) {
      const mat = lightRef.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = Math.sin(clock.elapsedTime * 6) > 0 ? 2 : 0.1
    }
  })

  return (
    <group>
      <Line
        points={[[0, FLOORS * FLOOR_HEIGHT, 0], [0, topY, 0]]}
        color="#00ffff"
        transparent
        opacity={0.5}
        lineWidth={2}
      />
      <mesh ref={lightRef} position={[0, topY, 0]}>
        <sphereGeometry args={[0.15, 12, 12]} />
        <meshStandardMaterial color="#ff0033" emissive="#ff0033" emissiveIntensity={2} />
      </mesh>
    </group>
  )
}

/* ═══════════════════════════════════════
   GROUND GRID
═══════════════════════════════════════ */
function GroundGrid() {
  return (
    <group position={[0, -0.1, 0]}>
      <gridHelper args={[40, 40, 0x004d59, 0x001a1f]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#010306" transparent opacity={0.95} />
      </mesh>
    </group>
  )
}

/* ═══════════════════════════════════════
   FLOOR LABEL
═══════════════════════════════════════ */
function FloorLabel({ floorNum, isActive, isDim }: {
  floorNum: number; isActive: boolean; isDim: boolean;
}) {
  const y = (floorNum - 1) * FLOOR_HEIGHT + FLOOR_HEIGHT / 2
  if (isDim) return null
  return (
    <Html position={[-BUILDING_W / 2 - 0.8, y, 0]} style={{ pointerEvents: 'none', whiteSpace: 'nowrap' }}>
      <div style={{
        fontFamily: "'Orbitron', sans-serif",
        fontSize: isActive ? 12 : 10,
        color: '#00ffff',
        fontWeight: isActive ? 700 : 400,
        textShadow: '0 0 6px #000, 0 0 12px #000',
        transform: 'translateX(-100%)',
      }}>
        {`F${floorNum}`}
      </div>
    </Html>
  )
}

/* ═══════════════════════════════════════
   SCENE CONTENT
═══════════════════════════════════════ */
function SceneContent({ personnel, selectedId, onSelect, activeFloor }: Building3DSceneProps) {
  const visPersonnel = personnel.filter(p => activeFloor === 0 || p.floor === activeFloor)

  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight position={[10, 20, 10]} intensity={0.4} color="#88ccff" />
      <pointLight position={[0, FLOORS * FLOOR_HEIGHT + 3, 0]} intensity={0.5} color="#00ffff" distance={30} />

      <GroundGrid />

      {Array.from({ length: FLOORS }, (_, i) => {
        const fl = i + 1
        const isActive = activeFloor === fl
        const isDim = activeFloor !== 0 && !isActive
        const floorPers = personnel.filter(p => p.floor === fl)
        const avgSmoke = floorPers.length > 0
          ? floorPers.reduce((a, p) => a + p.smoke, 0) / floorPers.length
          : 0.08

        return (
          <group key={fl}>
            <FloorSlab floorNum={fl} isActive={isActive} isDim={isDim} />
            <FloorBox floorNum={fl} isActive={isActive} isDim={isDim} avgSmoke={avgSmoke} />
            <WindowRow floorNum={fl} isDim={isDim} avgSmoke={avgSmoke} face="front" />
            <WindowRow floorNum={fl} isDim={isDim} avgSmoke={avgSmoke} face="back" />
            <WindowRow floorNum={fl} isDim={isDim} avgSmoke={avgSmoke} face="right" />
            <WindowRow floorNum={fl} isDim={isDim} avgSmoke={avgSmoke} face="left" />
            <SmokeParticles floorNum={fl} avgSmoke={avgSmoke} isDim={isDim} />
            <FloorLabel floorNum={fl} isActive={isActive} isDim={isDim} />
          </group>
        )
      })}

      <Antenna />

      {visPersonnel.map(p => (
        <PersonnelDot
          key={p.id}
          p={p}
          isSelected={p.id === selectedId}
          onClick={() => onSelect(p.id === selectedId ? null : p.id)}
        />
      ))}
    </>
  )
}

/* ═══════════════════════════════════════
   MAIN EXPORTED COMPONENT
═══════════════════════════════════════ */
export default function Building3DScene(props: Building3DSceneProps) {
  return (
    <div style={{ width: '100%', height: '100%', minHeight: 520, position: 'relative' }}>
      <Canvas
        camera={{ position: [18, 14, 18], fov: 45, near: 0.1, far: 200 }}
        style={{ background: '#010306' }}
        onPointerMissed={() => props.onSelect(null)}
      >
        <SceneContent {...props} />
        <OrbitControls
          enableDamping
          dampingFactor={0.08}
          minDistance={8}
          maxDistance={50}
          maxPolarAngle={Math.PI / 2.05}
          target={[0, FLOORS * FLOOR_HEIGHT / 2, 0]}
        />
      </Canvas>

      {/* HUD overlay */}
      <div style={{
        position: 'absolute', top: 8, left: 8, pointerEvents: 'none',
        fontFamily: "'Share Tech Mono', monospace", fontSize: 9, color: '#00ffff', opacity: 0.6,
      }}>
        DRAG to rotate · SCROLL to zoom · RIGHT-CLICK to pan
      </div>

      {/* Legend */}
      <div style={{
        position: 'absolute', bottom: 8, left: 8, pointerEvents: 'none',
        fontFamily: "'Share Tech Mono', monospace", fontSize: 9,
        display: 'flex', gap: 12,
      }}>
        {[
          { col: '#00ff88', label: 'SAFE' },
          { col: '#ff6600', label: 'WARN' },
          { col: '#ff0033', label: 'DANGER' },
        ].map(l => (
          <span key={l.label} style={{ color: l.col, display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: l.col, display: 'inline-block', boxShadow: `0 0 6px ${l.col}` }} />
            {l.label}
          </span>
        ))}
      </div>

      {/* LIVE badge */}
      <div style={{
        position: 'absolute', top: 8, right: 12, pointerEvents: 'none',
        fontFamily: "'Share Tech Mono', monospace", fontSize: 9, color: '#00ff88',
        display: 'flex', alignItems: 'center', gap: 4,
      }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#00ff88', boxShadow: '0 0 8px #00ff88', animation: 'blink 1s step-end infinite', display: 'inline-block' }} />
        LIVE 3D
      </div>
    </div>
  )
}
