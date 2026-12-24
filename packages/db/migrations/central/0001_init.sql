-- ss-central (binding DB_CENTRAL). A subset of the TDD §9 DDL; same names.
-- Times are INTEGER epoch ms (UTC). IDs are UUIDv7 TEXT unless noted.

CREATE TABLE zones (
  id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, name_en TEXT NOT NULL, name_gu TEXT NOT NULL,
  db_binding TEXT NOT NULL UNIQUE
);
CREATE TABLE wards (
  id TEXT PRIMARY KEY, zone_id TEXT NOT NULL REFERENCES zones(id), code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL, name_gu TEXT NOT NULL, cluster_code TEXT,
  center_lat REAL NOT NULL, center_lng REAL NOT NULL, active INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX wards_zone ON wards (zone_id);
CREATE TABLE beats (
  id TEXT PRIMARY KEY, ward_id TEXT NOT NULL REFERENCES wards(id), code TEXT NOT NULL, name TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1, UNIQUE (ward_id, code)
);
CREATE TABLE categories (
  id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, name_en TEXT NOT NULL, name_gu TEXT NOT NULL,
  default_priority TEXT NOT NULL CHECK (default_priority IN ('P1','P2')), default_deadline_h INTEGER NOT NULL
);
CREATE TABLE reason_codes (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('decline','file','transfer','return','appeal','dismiss','override','cancel','reopen')),
  code TEXT NOT NULL, label_en TEXT NOT NULL, label_gu TEXT NOT NULL, reroute_to TEXT,
  active INTEGER NOT NULL DEFAULT 1, UNIQUE (kind, code)
);

-- Identity. MVP deviation: the TDD uses Better Auth (phone OTP + passkeys). The
-- demo signs in with employee number + PIN so reviewers can log in; pin_hash is
-- PBKDF2-SHA256 and exists only for the demo.
CREATE TABLE user (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, name_en TEXT NOT NULL, phone_hmac TEXT, created_at INTEGER NOT NULL
);
CREATE TABLE session (
  id TEXT PRIMARY KEY,                 -- SHA-256 of the cookie token; the token itself is never stored
  user_id TEXT NOT NULL REFERENCES user(id),
  expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL, user_agent TEXT
);
CREATE INDEX session_user ON session (user_id);
CREATE TABLE staff (
  user_id TEXT PRIMARY KEY REFERENCES user(id),
  employee_no TEXT NOT NULL UNIQUE, designation TEXT NOT NULL,
  employer TEXT NOT NULL CHECK (employer IN ('SMC','CONTRACTOR')),
  home_zone_id TEXT REFERENCES zones(id),
  status TEXT NOT NULL CHECK (status IN ('active','suspended','transferred','retired')),
  session_class TEXT NOT NULL CHECK (session_class IN ('field','officer')),
  lang TEXT NOT NULL DEFAULT 'gu',
  pin_hash TEXT NOT NULL, pin_salt TEXT NOT NULL,
  failed_logins INTEGER NOT NULL DEFAULT 0, locked_until INTEGER,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE role_assignments (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES staff(user_id),
  role TEXT NOT NULL CHECK (role IN ('MUKADAM','SSI','SI','CHIEF_SI','DYHO','HQ','COMMAND_CENTRE',
                                     'CONTRACTOR','CORPORATOR','VIGILANCE','IT_ADMIN','KAMDAR')),
  scope_type TEXT NOT NULL CHECK (scope_type IN ('beat','ward','zone','city')),
  scope_id TEXT NOT NULL, valid_from INTEGER NOT NULL, valid_to INTEGER,
  granted_by TEXT NOT NULL, approved_by TEXT, reason TEXT
);
CREATE INDEX ra_user ON role_assignments (user_id, valid_to);
CREATE INDEX ra_scope ON role_assignments (scope_type, scope_id, role);
CREATE TABLE devices (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES staff(user_id), ua_hash TEXT NOT NULL,
  activated_at INTEGER NOT NULL, last_seen_at INTEGER, last_clock_offset_ms INTEGER,
  blocked_at INTEGER, blocked_by TEXT
);
CREATE INDEX devices_user ON devices (user_id);

-- Cross-zone indexes
CREATE TABLE task_directory (
  task_id TEXT PRIMARY KEY, zone_id TEXT NOT NULL REFERENCES zones(id), ward_id TEXT NOT NULL,
  display_no TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL, moved_from TEXT, archive_key TEXT
);
CREATE TABLE photo_hash_index (          -- BR-03: exact photo reuse is blocked city-wide
  sha256 TEXT PRIMARY KEY, photo_id TEXT NOT NULL, task_id TEXT NOT NULL, zone_id TEXT NOT NULL,
  reserved_at INTEGER NOT NULL, confirmed INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE security_log (
  id TEXT PRIMARY KEY, at INTEGER NOT NULL, user_id TEXT, event TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('ok','fail','blocked')), ip_hash TEXT, colo TEXT,
  detail_json TEXT CHECK (detail_json IS NULL OR json_valid(detail_json))
);
CREATE INDEX seclog_at ON security_log (at);
