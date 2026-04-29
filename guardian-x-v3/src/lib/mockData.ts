export interface PersonnelRecord {
  id: number; name: string; role: string; badge: string;
  x: number; y: number; floor: number; status: string;
  heartRate: number; o2: number; smoke: number; temp: number;
  lastSeen: number; zone: string; active: boolean;
}

export interface AlertRecord {
  id: number; type: string; message: string; severity: string; time: number;
}

export let MOCK_PERSONNEL: PersonnelRecord[] = [
  { id:1,  name:'ALPHA-01',    role:'Firefighter', badge:'FF-001', x:12,  y:3,   floor:1, status:'danger', heartRate:142, o2:87,  smoke:0.88, temp:48, lastSeen:Date.now()-14000, zone:'Server Room',   active:true },
  { id:2,  name:'BRAVO-02',    role:'Paramedic',   badge:'PM-002', x:-8,  y:5,   floor:1, status:'warn',   heartRate:116, o2:93,  smoke:0.44, temp:38, lastSeen:Date.now()-3000,  zone:'Lobby',         active:true },
  { id:3,  name:'CHARLIE-03',  role:'Firefighter', badge:'FF-003', x:5,   y:-4,  floor:2, status:'safe',   heartRate:98,  o2:98,  smoke:0.10, temp:28, lastSeen:Date.now()-1000,  zone:'Office A',      active:true },
  { id:4,  name:'DELTA-04',    role:'Commander',   badge:'CM-004', x:-3,  y:7,   floor:2, status:'warn',   heartRate:109, o2:91,  smoke:0.58, temp:42, lastSeen:Date.now()-9000,  zone:'Stairwell B',   active:true },
  { id:5,  name:'ECHO-05',     role:'Firefighter', badge:'FF-005', x:9,   y:2,   floor:3, status:'danger', heartRate:158, o2:81,  smoke:0.94, temp:62, lastSeen:Date.now()-47000, zone:'Lab',           active:true },
  { id:6,  name:'FOXTROT-06',  role:'Medic',       badge:'MD-006', x:-6,  y:-3,  floor:3, status:'warn',   heartRate:121, o2:90,  smoke:0.65, temp:45, lastSeen:Date.now()-6000,  zone:'Storage',       active:true },
  { id:7,  name:'GOLF-07',     role:'Firefighter', badge:'FF-007', x:2,   y:8,   floor:4, status:'safe',   heartRate:104, o2:96,  smoke:0.18, temp:31, lastSeen:Date.now()-2000,  zone:'Conference Rm', active:true },
  { id:8,  name:'HOTEL-08',    role:'Firefighter', badge:'FF-008', x:10,  y:-6,  floor:4, status:'warn',   heartRate:133, o2:89,  smoke:0.72, temp:52, lastSeen:Date.now()-18000, zone:'Pump Room',     active:true },
  { id:9,  name:'INDIA-09',    role:'Civilian',    badge:'CV-009', x:-9,  y:4,   floor:5, status:'danger', heartRate:145, o2:83,  smoke:0.91, temp:58, lastSeen:Date.now()-33000, zone:'Roof Access',   active:true },
  { id:10, name:'JULIET-10',   role:'Commander',   badge:'CM-010', x:4,   y:-8,  floor:5, status:'safe',   heartRate:88,  o2:99,  smoke:0.05, temp:25, lastSeen:Date.now()-500,   zone:'Command Post',  active:true },
  { id:11, name:'KILO-11',     role:'Firefighter', badge:'FF-011', x:-4,  y:6,   floor:6, status:'danger', heartRate:161, o2:78,  smoke:0.97, temp:71, lastSeen:Date.now()-61000, zone:'Penthouse',     active:true },
  { id:12, name:'LIMA-12',     role:'Medic',       badge:'MD-012', x:7,   y:1,   floor:6, status:'warn',   heartRate:127, o2:88,  smoke:0.76, temp:55, lastSeen:Date.now()-11000, zone:'Mech Room',     active:true },
  { id:13, name:'MIKE-13',     role:'Firefighter', badge:'FF-013', x:-11, y:-5,  floor:1, status:'safe',   heartRate:95,  o2:97,  smoke:0.09, temp:27, lastSeen:Date.now()-800,   zone:'Cafeteria',     active:true },
  { id:14, name:'NOVEMBER-14', role:'Paramedic',   badge:'PM-014', x:6,   y:9,   floor:2, status:'warn',   heartRate:118, o2:92,  smoke:0.48, temp:40, lastSeen:Date.now()-7000,  zone:'Stairwell A',   active:true },
  { id:15, name:'OSCAR-15',    role:'Civilian',    badge:'CV-015', x:-7,  y:-9,  floor:3, status:'danger', heartRate:152, o2:80,  smoke:0.93, temp:67, lastSeen:Date.now()-55000, zone:'Basement',      active:true },
]

export let MOCK_ALERTS: AlertRecord[] = [
  { id:1,  type:'SOS',         severity:'critical', time:Date.now()-47000,  message:'ECHO-05 emergency beacon activated — Lab Floor 3' },
  { id:2,  type:'SOS',         severity:'critical', time:Date.now()-61000,  message:'KILO-11 unresponsive — Penthouse Floor 6' },
  { id:3,  type:'LOW_O2',      severity:'critical', time:Date.now()-60000,  message:'KILO-11 oxygen at 78% — critical threshold breached' },
  { id:4,  type:'LOW_O2',      severity:'critical', time:Date.now()-54000,  message:'OSCAR-15 oxygen at 80% — Basement Floor 3' },
  { id:5,  type:'LOW_O2',      severity:'high',     time:Date.now()-14000,  message:'ALPHA-01 oxygen at 87% — Server Room Floor 1' },
  { id:6,  type:'HIGH_TEMP',   severity:'critical', time:Date.now()-58000,  message:'KILO-11 body temp 71°C — extreme heat exposure' },
  { id:7,  type:'HIGH_TEMP',   severity:'high',     time:Date.now()-45000,  message:'ECHO-05 body temp 62°C — thermal alert Floor 3' },
  { id:8,  type:'HIGH_TEMP',   severity:'high',     time:Date.now()-32000,  message:'OSCAR-15 body temp 67°C — heat stress critical' },
  { id:9,  type:'SMOKE',       severity:'critical', time:Date.now()-55000,  message:'Extreme smoke density Floor 6 — 97% saturation' },
  { id:10, type:'SMOKE',       severity:'high',     time:Date.now()-90000,  message:'High smoke Floor 3 Lab area — evacuation advised' },
  { id:11, type:'SMOKE',       severity:'high',     time:Date.now()-32000,  message:'Smoke spreading Floor 5 Roof Access corridor' },
  { id:12, type:'SIGNAL_LOST', severity:'high',     time:Date.now()-59000,  message:'KILO-11 signal weak — structural interference Floor 6' },
  { id:13, type:'SIGNAL_LOST', severity:'high',     time:Date.now()-53000,  message:'OSCAR-15 signal intermittent — Basement Floor 3' },
  { id:14, type:'HIGH_HR',     severity:'critical', time:Date.now()-60000,  message:'KILO-11 heart rate 161 BPM — cardiac stress alert' },
  { id:15, type:'HIGH_HR',     severity:'high',     time:Date.now()-46000,  message:'ECHO-05 heart rate 158 BPM — extreme exertion' },
  { id:16, type:'EVACUATION',  severity:'critical', time:Date.now()-30000,  message:'Floor 6 evacuation order — all units withdraw immediately' },
  { id:17, type:'EVACUATION',  severity:'high',     time:Date.now()-20000,  message:'Floor 3 partial evacuation — Lab sector compromised' },
  { id:18, type:'SYSTEM',      severity:'medium',   time:Date.now()-120000, message:'UWB anchor F6-NW offline — coverage gap detected' },
]

let nextId = 16

export function addPersonnel(p: Omit<PersonnelRecord, 'id' | 'lastSeen' | 'active'>): PersonnelRecord {
  const entry: PersonnelRecord = { ...p, id: nextId++, lastSeen: Date.now(), active: true }
  MOCK_PERSONNEL.push(entry)
  // Also add a system alert for new unit
  MOCK_ALERTS.unshift({
    id: MOCK_ALERTS.length + 100,
    type: 'SYSTEM',
    severity: 'medium',
    time: Date.now(),
    message: `${p.name} (${p.role}) registered — deployed to ${p.zone} Floor ${p.floor}`,
  })
  return entry
}

export function getPersonnel(): PersonnelRecord[] {
  return MOCK_PERSONNEL.filter(p => p.active)
}

export function getAlerts(): AlertRecord[] {
  return [...MOCK_ALERTS].sort((a, b) => b.time - a.time)
}
