-- ss-zone-01 .. ss-zone-09 (bindings DB_Z01..DB_Z09; identical schema). Subset of TDD §9.

CREATE TABLE seq_counter (name TEXT PRIMARY KEY, value INTEGER NOT NULL);
INSERT INTO seq_counter VALUES ('change', 0);
CREATE TABLE display_counters (yymm TEXT PRIMARY KEY, value INTEGER NOT NULL);

CREATE TABLE gvp (
  id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, ward_id TEXT NOT NULL, landmark TEXT,
  lat REAL NOT NULL, lng REAL NOT NULL, h3_r10 TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active','transformed','reopened','retired')),
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);

CREATE TABLE tasks (
  id TEXT PRIMARY KEY, display_no TEXT NOT NULL UNIQUE, zone_id TEXT NOT NULL, ward_id TEXT NOT NULL,
  beat_id TEXT, category_id TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('cms','swachhata','staff','cctv','route_miss','gvp_check')),
  status TEXT NOT NULL CHECK (status IN ('New','Triaged','Assigned','Acknowledged','InProgress',
                   'Submitted','UnderVerification','Verified','Closed',
                   'Merged','Filed','Transferred','Returned','Appeal','Reopened')),
  priority TEXT NOT NULL CHECK (priority IN ('P1','P2')),
  severity TEXT CHECK (severity IN ('S','M','L')),
  lat REAL NOT NULL, lng REAL NOT NULL, accuracy_m REAL,
  h3_r10 TEXT NOT NULL, h3_r9 TEXT NOT NULL,
  landmark TEXT, description TEXT, instruction TEXT,
  reporter_id TEXT, mukadam_id TEXT, ssi_id TEXT,
  gvp_id TEXT REFERENCES gvp(id), merged_into TEXT REFERENCES tasks(id), transferred_to TEXT,
  external_ref TEXT,                       -- CMS complaint no. / Swachhata id (task_sources in the TDD)
  received_at INTEGER NOT NULL, due_at INTEGER NOT NULL,
  risk_tier TEXT CHECK (risk_tier IN ('low','medium','high')),
  return_count INTEGER NOT NULL DEFAULT 0, decline_count INTEGER NOT NULL DEFAULT 0,
  transfer_count INTEGER NOT NULL DEFAULT 0, reopen_count INTEGER NOT NULL DEFAULT 0,
  late_sync INTEGER NOT NULL DEFAULT 0, last_decline_reason TEXT,
  version INTEGER NOT NULL DEFAULT 1, change_seq INTEGER NOT NULL,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, submitted_at INTEGER, verified_at INTEGER, closed_at INTEGER
);
CREATE INDEX t_ward_status_due ON tasks (ward_id, status, due_at);
CREATE INDEX t_mukadam_status  ON tasks (mukadam_id, status, due_at) WHERE mukadam_id IS NOT NULL;
CREATE INDEX t_dup             ON tasks (h3_r10, category_id, received_at);
CREATE INDEX t_ward_seq        ON tasks (ward_id, change_seq);
CREATE INDEX t_mukadam_seq     ON tasks (mukadam_id, change_seq);

CREATE TABLE task_events (                 -- append-only history (W7)
  id TEXT PRIMARY KEY, task_id TEXT NOT NULL, seq INTEGER NOT NULL, kind TEXT NOT NULL,
  from_status TEXT, to_status TEXT, actor_id TEXT NOT NULL, actor_role TEXT NOT NULL,
  reason_code TEXT, note TEXT, lat REAL, lng REAL, accuracy_m REAL,
  device_created_at INTEGER, clock_offset_ms INTEGER, server_time INTEGER NOT NULL,
  late_sync INTEGER NOT NULL DEFAULT 0, clock_jump INTEGER NOT NULL DEFAULT 0,
  payload_json TEXT CHECK (payload_json IS NULL OR json_valid(payload_json)),
  prev_hash TEXT, hash TEXT NOT NULL,      -- SHA-256 chain per task: tamper evidence
  UNIQUE (task_id, seq)
);
CREATE INDEX te_server_time ON task_events (server_time);
CREATE TRIGGER te_no_update BEFORE UPDATE ON task_events
BEGIN SELECT RAISE(ABORT, 'task_events is append-only'); END;

CREATE TABLE assignments (
  id TEXT PRIMARY KEY, task_id TEXT NOT NULL REFERENCES tasks(id), beat_id TEXT, mukadam_id TEXT,
  assigned_by TEXT NOT NULL, assigned_at INTEGER NOT NULL,
  response TEXT CHECK (response IN ('acknowledged','declined')), responded_at INTEGER,
  decline_reason_code TEXT, superseded_at INTEGER
);
CREATE INDEX a_task ON assignments (task_id, assigned_at);

CREATE TABLE photos (
  id TEXT PRIMARY KEY, task_id TEXT NOT NULL REFERENCES tasks(id),
  kind TEXT NOT NULL CHECK (kind IN ('report','before','after','already_clean','decline','appeal','gvp_check')),
  evidence_state TEXT NOT NULL DEFAULT 'attached' CHECK (evidence_state IN ('attached','unattached')),
  sha256 TEXT NOT NULL, dhash TEXT NOT NULL,   -- not UNIQUE (TDD has UNIQUE): a reused photo must be kept as evidence; photo_hash_index flags it
  r2_key_orig TEXT NOT NULL, r2_key_thumb TEXT NOT NULL,
  mime TEXT NOT NULL CHECK (mime IN ('image/webp','image/jpeg')),
  bytes INTEGER NOT NULL CHECK (bytes BETWEEN 1 AND 1500000), width INTEGER, height INTEGER,
  lat REAL NOT NULL, lng REAL NOT NULL, accuracy_m REAL,
  mock_location INTEGER NOT NULL DEFAULT 0,  -- BR-24; the demo's "sample photo / simulated GPS" sets this
  h3_r9 TEXT NOT NULL, distance_to_task_m REAL,
  captured_by TEXT NOT NULL, device_created_at INTEGER NOT NULL, received_at INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending_upload','uploaded','checked','rejected')),
  late_sync INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX p_task ON photos (task_id, kind);
CREATE INDEX p_sha ON photos (sha256);
CREATE INDEX p_neardup ON photos (h3_r9, received_at);

CREATE TABLE photo_checks (
  photo_id TEXT PRIMARY KEY REFERENCES photos(id),
  sha_verified INTEGER NOT NULL, reused_from_task TEXT,
  near_dup_photo_id TEXT, near_dup_bits INTEGER,
  distance_to_before_m REAL, distance_ok INTEGER, time_gap_min REAL,
  ai_model TEXT, ai_model_version TEXT, ai_result_json TEXT, ai_cleared_p REAL,
  checked_at INTEGER NOT NULL
);

CREATE TABLE verifications (
  id TEXT PRIMARY KEY, task_id TEXT NOT NULL REFERENCES tasks(id), attempt_no INTEGER NOT NULL,
  verifier_id TEXT NOT NULL, verifier_role TEXT NOT NULL, risk_tier TEXT NOT NULL, risk_reasons_json TEXT,
  decision TEXT NOT NULL CHECK (decision IN ('approve','return','file')),
  reason_code TEXT, note TEXT, audit_sample INTEGER NOT NULL DEFAULT 0, override_reason TEXT,
  ai_agreed INTEGER, decided_at INTEGER NOT NULL,
  UNIQUE (task_id, attempt_no),
  CHECK (decision = 'approve' OR reason_code IS NOT NULL)          -- BR-15
);
CREATE INDEX v_verifier ON verifications (verifier_id, decided_at);

CREATE TABLE appeals (
  id TEXT PRIMARY KEY, task_id TEXT NOT NULL REFERENCES tasks(id),
  verification_id TEXT NOT NULL UNIQUE REFERENCES verifications(id),
  raised_by TEXT NOT NULL, reason_code TEXT NOT NULL, note TEXT, raised_at INTEGER NOT NULL,
  reviewer_id TEXT, decision TEXT CHECK (decision IN ('upheld','dismissed')), decision_note TEXT, decided_at INTEGER
);
CREATE INDEX ap_open ON appeals (decided_at) WHERE decided_at IS NULL;

CREATE TABLE duplicate_candidates (        -- BR-01 suggestions; never auto-merged
  id TEXT PRIMARY KEY, task_a TEXT NOT NULL REFERENCES tasks(id), task_b TEXT NOT NULL REFERENCES tasks(id),
  distance_m REAL NOT NULL, hours_apart REAL NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('suggested','merged','dismissed','split')),
  primary_task TEXT, decided_by TEXT, decided_at INTEGER,
  UNIQUE (task_a, task_b), CHECK (task_a < task_b)
);
CREATE INDEX dc_open ON duplicate_candidates (status) WHERE status = 'suggested';

-- AI suggestions are stored so acceptance can be measured (README: impact).
CREATE TABLE ai_suggestions (
  id TEXT PRIMARY KEY, task_id TEXT NOT NULL REFERENCES tasks(id),
  step TEXT NOT NULL CHECK (step IN ('triage','instruction','after_photo','return_reason')),
  model TEXT NOT NULL, result_json TEXT NOT NULL CHECK (json_valid(result_json)),
  confidence REAL, outcome TEXT CHECK (outcome IN ('accepted','edited','rejected')), decided_by TEXT,
  created_at INTEGER NOT NULL, decided_at INTEGER
);
CREATE INDEX ai_task ON ai_suggestions (task_id, step);

CREATE TABLE cms_sync (
  id TEXT PRIMARY KEY, task_id TEXT NOT NULL REFERENCES tasks(id),
  route TEXT NOT NULL CHECK (route IN ('R1','R2','R3')),
  status TEXT NOT NULL CHECK (status IN ('ready','copied','exported','acknowledged','dead_lettered')),
  payload_json TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, last_error TEXT,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);

CREATE TABLE audit_log (                   -- sensitive reads and overrides (BR-28); append-only
  id TEXT PRIMARY KEY, at INTEGER NOT NULL, user_id TEXT NOT NULL, role TEXT NOT NULL,
  action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, reason TEXT, ip_hash TEXT
);
CREATE INDEX al_entity ON audit_log (entity_type, entity_id);
CREATE TRIGGER al_no_update BEFORE UPDATE ON audit_log
BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;

CREATE TABLE task_proposals (              -- BR-23: device changes that lost to the server
  id TEXT PRIMARY KEY, task_id TEXT NOT NULL, op_json TEXT NOT NULL, base_version INTEGER NOT NULL,
  server_version INTEGER NOT NULL, proposed_by TEXT NOT NULL, received_at INTEGER NOT NULL,
  resolution TEXT NOT NULL DEFAULT 'open' CHECK (resolution IN ('open','accepted','discarded'))
);
CREATE INDEX tp_open ON task_proposals (task_id) WHERE resolution = 'open';

CREATE TABLE sync_ops (                    -- idempotency store, 7 days; also REST Idempotency-Key
  op_id TEXT NOT NULL, user_id TEXT NOT NULL, request_sha256 TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('applied','duplicate','conflict','rejected')),
  result_json TEXT NOT NULL, created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, op_id)
);
CREATE INDEX so_age ON sync_ops (created_at);
