-- ============================================================
-- GUARDIAN-X v3 — MySQL Schema
-- Run: mysql -u root -p < database_schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS emergency_tracker;
USE emergency_tracker;

CREATE TABLE IF NOT EXISTS personnel (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  role       ENUM('Firefighter','Paramedic','Medic','Commander','Civilian','Engineer','K9 Handler') NOT NULL,
  badge_id   VARCHAR(50) UNIQUE NOT NULL,
  active     TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS location_snapshots (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  personnel_id  INT NOT NULL,
  x             FLOAT NOT NULL,
  y             FLOAT NOT NULL,
  floor         INT NOT NULL,
  zone          VARCHAR(100),
  status        ENUM('safe','warn','danger') DEFAULT 'safe',
  heart_rate    INT,
  o2_saturation FLOAT,
  smoke_density FLOAT,
  temp          FLOAT COMMENT 'Body/ambient temperature °C',
  recorded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (personnel_id) REFERENCES personnel(id),
  INDEX idx_personnel_time (personnel_id, recorded_at),
  INDEX idx_floor_time     (floor, recorded_at)
);

CREATE TABLE IF NOT EXISTS alerts (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  personnel_id INT,
  alert_type   ENUM('SOS','LOW_O2','HIGH_TEMP','SMOKE','SIGNAL_LOST','HIGH_HR','EVACUATION','SYSTEM') NOT NULL,
  severity     ENUM('low','medium','high','critical') NOT NULL,
  message      TEXT NOT NULL,
  resolved     TINYINT(1) DEFAULT 0,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at  TIMESTAMP NULL,
  FOREIGN KEY (personnel_id) REFERENCES personnel(id),
  INDEX idx_active (resolved, created_at)
);

CREATE TABLE IF NOT EXISTS ai_predictions (
  id           BIGINT AUTO_INCREMENT PRIMARY KEY,
  personnel_id INT NOT NULL,
  risk_score   INT NOT NULL,
  recommendation TEXT,
  factors      JSON,
  model_version VARCHAR(50),
  predicted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (personnel_id) REFERENCES personnel(id)
);

CREATE TABLE IF NOT EXISTS sensor_nodes (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  node_id        VARCHAR(50) UNIQUE NOT NULL,
  floor          INT NOT NULL,
  x FLOAT, y FLOAT, z FLOAT,
  type           ENUM('UWB','WiFi_RTT','BLE','Camera','Smoke','Gas') NOT NULL,
  active         TINYINT(1) DEFAULT 1,
  last_heartbeat TIMESTAMP
);

-- ── SEED: Personnel ────────────────────────────────────────
INSERT IGNORE INTO personnel (name, role, badge_id) VALUES
('ALPHA-01',    'Firefighter', 'FF-001'),
('BRAVO-02',    'Paramedic',   'PM-002'),
('CHARLIE-03',  'Firefighter', 'FF-003'),
('DELTA-04',    'Commander',   'CM-004'),
('ECHO-05',     'Firefighter', 'FF-005'),
('FOXTROT-06',  'Medic',       'MD-006'),
('GOLF-07',     'Firefighter', 'FF-007'),
('HOTEL-08',    'Firefighter', 'FF-008'),
('INDIA-09',    'Civilian',    'CV-009'),
('JULIET-10',   'Commander',   'CM-010'),
('KILO-11',     'Firefighter', 'FF-011'),
('LIMA-12',     'Medic',       'MD-012'),
('MIKE-13',     'Firefighter', 'FF-013'),
('NOVEMBER-14', 'Paramedic',   'PM-014'),
('OSCAR-15',    'Civilian',    'CV-015');

-- ── SEED: Sensor nodes ────────────────────────────────────
INSERT IGNORE INTO sensor_nodes (node_id, floor, x, y, z, type) VALUES
('UWB-F1-NW',1,-10,-8, 0,'UWB'),('UWB-F1-NE',1, 10,-8, 0,'UWB'),
('UWB-F1-SW',1,-10, 8, 0,'UWB'),('UWB-F1-SE',1, 10, 8, 0,'UWB'),
('UWB-F2-NW',2,-10,-8, 4,'UWB'),('UWB-F2-NE',2, 10,-8, 4,'UWB'),
('UWB-F3-NW',3,-10,-8, 8,'UWB'),('UWB-F3-NE',3, 10,-8, 8,'UWB'),
('UWB-F4-NW',4,-10,-8,12,'UWB'),('UWB-F4-NE',4, 10,-8,12,'UWB'),
('UWB-F5-NW',5,-10,-8,16,'UWB'),('UWB-F5-NE',5, 10,-8,16,'UWB'),
('UWB-F6-NW',6,-10,-8,20,'UWB'),('UWB-F6-NE',6, 10,-8,20,'UWB'),
('CAM-F1-01',1,  0, 0, 0,'Camera'),('CAM-F2-01',2, 0, 0, 4,'Camera'),
('CAM-F3-01',3,  0, 0, 8,'Camera'),('CAM-F4-01',4, 0, 0,12,'Camera'),
('CAM-F5-01',5,  0, 0,16,'Camera'),
('SMK-F3-01',3,  0, 0, 8,'Smoke'),('SMK-F6-01',6,0,0,20,'Smoke');

-- ── SEED: Initial location snapshots ─────────────────────
INSERT INTO location_snapshots (personnel_id,x,y,floor,zone,status,heart_rate,o2_saturation,smoke_density,temp) VALUES
(1, 12, 3,1,'Server Room','danger',142,87,0.88,48),
(2, -8, 5,1,'Lobby',      'warn',  116,93,0.44,38),
(3,  5,-4,2,'Office A',   'safe',   98,98,0.10,28),
(4, -3, 7,2,'Stairwell B','warn',  109,91,0.58,42),
(5,  9, 2,3,'Lab',        'danger',158,81,0.94,62),
(6, -6,-3,3,'Storage',    'warn',  121,90,0.65,45),
(7,  2, 8,4,'Conference Rm','safe',104,96,0.18,31),
(8, 10,-6,4,'Pump Room',  'warn',  133,89,0.72,52),
(9, -9, 4,5,'Roof Access','danger',145,83,0.91,58),
(10, 4,-8,5,'Command Post','safe',  88,99,0.05,25),
(11,-4, 6,6,'Penthouse',  'danger',161,78,0.97,71),
(12, 7, 1,6,'Mech Room',  'warn',  127,88,0.76,55),
(13,-11,-5,1,'Cafeteria', 'safe',   95,97,0.09,27),
(14, 6, 9,2,'Stairwell A','warn',  118,92,0.48,40),
(15,-7,-9,3,'Basement',   'danger',152,80,0.93,67);

-- ── SEED: Alerts ─────────────────────────────────────────
INSERT INTO alerts (personnel_id,alert_type,severity,message) VALUES
(5, 'SOS',        'critical','ECHO-05 emergency beacon — Lab Floor 3'),
(11,'SOS',        'critical','KILO-11 unresponsive — Penthouse Floor 6'),
(11,'LOW_O2',     'critical','KILO-11 oxygen at 78% — critical threshold'),
(15,'LOW_O2',     'critical','OSCAR-15 oxygen at 80% — Basement Floor 3'),
(1, 'LOW_O2',     'high',    'ALPHA-01 oxygen at 87% — Server Room F1'),
(11,'HIGH_TEMP',  'critical','KILO-11 body temp 71°C — extreme heat'),
(5, 'HIGH_TEMP',  'high',    'ECHO-05 body temp 62°C — thermal alert F3'),
(15,'HIGH_TEMP',  'high',    'OSCAR-15 body temp 67°C — heat stress'),
(11,'SMOKE',      'critical','Extreme smoke Floor 6 — 97% saturation'),
(5, 'SMOKE',      'high',    'High smoke Floor 3 Lab — evacuation advised'),
(9, 'SMOKE',      'high',    'Smoke spreading Floor 5 Roof Access'),
(11,'SIGNAL_LOST','high',    'KILO-11 signal weak — interference F6'),
(15,'SIGNAL_LOST','high',    'OSCAR-15 signal intermittent — Basement'),
(11,'HIGH_HR',    'critical','KILO-11 heart rate 161 BPM — cardiac stress'),
(5, 'HIGH_HR',    'high',    'ECHO-05 heart rate 158 BPM — extreme exertion'),
(NULL,'EVACUATION','critical','Floor 6 evacuation — all units withdraw now'),
(NULL,'EVACUATION','high',   'Floor 3 partial evacuation — Lab compromised'),
(NULL,'SYSTEM',   'medium',  'UWB anchor F6-NW offline — coverage gap');

-- ── USEFUL PRODUCTION QUERIES ─────────────────────────────

-- Latest position of all active personnel:
-- SELECT p.name, p.role, ls.*
-- FROM personnel p
-- JOIN location_snapshots ls ON ls.id = (
--   SELECT id FROM location_snapshots WHERE personnel_id=p.id ORDER BY recorded_at DESC LIMIT 1
-- ) WHERE p.active=1;

-- All unresolved critical alerts:
-- SELECT * FROM alerts WHERE resolved=0 AND severity='critical' ORDER BY created_at DESC;

-- Average smoke per floor:
-- SELECT floor, AVG(smoke_density) AS avg_smoke
-- FROM location_snapshots
-- WHERE recorded_at > DATE_SUB(NOW(), INTERVAL 5 MINUTE)
-- GROUP BY floor ORDER BY floor;
