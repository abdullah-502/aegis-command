-- =====================================================================
-- TactikOps — Future Cloud Sync Schema (Cloudflare D1 / SQLite)
-- Strictly Isolated inside worker/ (NEVER deploy into public dist/)
-- Privacy Rule: ZERO personal monthly spend / financial budget columns.
-- =====================================================================

PRAGMA foreign_keys = ON;

-- 1) Alliances & R4/R5 MQS Formula Configuration
CREATE TABLE IF NOT EXISTS alliances (
  id                TEXT PRIMARY KEY,
  tag               TEXT NOT NULL DEFAULT '',
  name              TEXT NOT NULL,
  district_num      TEXT DEFAULT '',
  hero_gen          TEXT DEFAULT '',
  trap_count        INTEGER NOT NULL DEFAULT 1 CHECK (trap_count IN (1, 2)),
  trap_size         INTEGER NOT NULL DEFAULT 3 CHECK (trap_size IN (2, 3)),
  weight_power      INTEGER NOT NULL DEFAULT 20 CHECK (weight_power BETWEEN 0 AND 100),
  weight_build      INTEGER NOT NULL DEFAULT 20 CHECK (weight_build BETWEEN 0 AND 100),
  weight_attendance INTEGER NOT NULL DEFAULT 30 CHECK (weight_attendance BETWEEN 0 AND 100),
  weight_duel_eff   INTEGER NOT NULL DEFAULT 20 CHECK (weight_duel_eff BETWEEN 0 AND 100),
  weight_freshness  INTEGER NOT NULL DEFAULT 10 CHECK (weight_freshness BETWEEN 0 AND 100),
  ledger_decay_days INTEGER NOT NULL DEFAULT 14 CHECK (ledger_decay_days BETWEEN 1 AND 90),
  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- 2) Live Alliance Member Profiles (No Personal Spend Data Permitted)
CREATE TABLE IF NOT EXISTS members (
  id                  TEXT PRIMARY KEY,
  alliance_id         TEXT NOT NULL REFERENCES alliances(id) ON DELETE CASCADE,
  name                TEXT NOT NULL,
  role                TEXT NOT NULL DEFAULT 'joiner' CHECK (role IN ('rally_lead', 'joiner', 'reserve')),
  power_m             REAL NOT NULL DEFAULT 0 CHECK (power_m >= 0),
  march_cap           INTEGER NOT NULL DEFAULT 150000 CHECK (march_cap >= 0),
  troop_tier          TEXT NOT NULL DEFAULT 'T9',
  build_quality       INTEGER NOT NULL DEFAULT 70 CHECK (build_quality BETWEEN 0 AND 100),
  trap_attendance_pct INTEGER NOT NULL DEFAULT 80 CHECK (trap_attendance_pct BETWEEN 0 AND 100),
  duel_efficiency     REAL NOT NULL DEFAULT 1.0 CHECK (duel_efficiency >= 0),
  shift_num           INTEGER NOT NULL DEFAULT 1 CHECK (shift_num IN (1, 2)),
  last_verified       TEXT NOT NULL, -- YYYY-MM-DD (UTC freshness decay anchor)
  pinned              INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
  pinned_trap_index   INTEGER DEFAULT NULL CHECK (pinned_trap_index IN (0, 1)),
  pinned_x            INTEGER DEFAULT NULL,
  pinned_y            INTEGER DEFAULT NULL,
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_members_alliance_role
  ON members (alliance_id, role, shift_num);

CREATE INDEX IF NOT EXISTS idx_members_alliance_verified
  ON members (alliance_id, last_verified);

-- 3) Historical Member Snapshots (Audit Trail & Diff-Only Verification)
CREATE TABLE IF NOT EXISTS member_snapshots (
  id                  TEXT PRIMARY KEY,
  alliance_id         TEXT NOT NULL REFERENCES alliances(id) ON DELETE CASCADE,
  member_id           TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  snapshot_date       TEXT NOT NULL, -- YYYY-MM-DD
  power_m             REAL NOT NULL,
  march_cap           INTEGER NOT NULL,
  troop_tier          TEXT NOT NULL,
  build_quality       INTEGER NOT NULL CHECK (build_quality BETWEEN 0 AND 100),
  trap_attendance_pct INTEGER NOT NULL CHECK (trap_attendance_pct BETWEEN 0 AND 100),
  duel_efficiency     REAL NOT NULL,
  computed_mqs        INTEGER NOT NULL CHECK (computed_mqs BETWEEN 0 AND 100),
  diff_json           TEXT DEFAULT '{}',
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_snapshots_member_date
  ON member_snapshots (member_id, snapshot_date DESC);

-- 4) Merit / Demerit Ledger ("له وعليه" with Auto-Decay Window)
CREATE TABLE IF NOT EXISTS ledger_entries (
  id                  TEXT PRIMARY KEY,
  alliance_id         TEXT NOT NULL REFERENCES alliances(id) ON DELETE CASCADE,
  member_id           TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  entry_type          TEXT NOT NULL CHECK (entry_type IN ('credit', 'debit')),
  delta_points        INTEGER NOT NULL CHECK (delta_points BETWEEN 1 AND 10),
  reason              TEXT NOT NULL,
  entry_date          TEXT NOT NULL, -- YYYY-MM-DD
  expires_days        INTEGER NOT NULL DEFAULT 14 CHECK (expires_days BETWEEN 1 AND 90),
  created_by_role     TEXT NOT NULL DEFAULT 'R4',
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_ledger_member_date
  ON ledger_entries (member_id, entry_date DESC);

-- 5) Saved Trap Hive Layouts & Min-Teleport Baseline Snapshots
CREATE TABLE IF NOT EXISTS trap_layouts (
  id                  TEXT PRIMARY KEY,
  alliance_id         TEXT NOT NULL REFERENCES alliances(id) ON DELETE CASCADE,
  label               TEXT NOT NULL DEFAULT 'Baseline',
  is_baseline         INTEGER NOT NULL DEFAULT 0 CHECK (is_baseline IN (0, 1)),
  trap_count          INTEGER NOT NULL DEFAULT 1 CHECK (trap_count IN (1, 2)),
  trap_size           INTEGER NOT NULL DEFAULT 3 CHECK (trap_size IN (2, 3)),
  obstacles_json      TEXT NOT NULL DEFAULT '{}',
  placements_json     TEXT NOT NULL DEFAULT '{}',
  avg_mqs             INTEGER NOT NULL DEFAULT 0 CHECK (avg_mqs BETWEEN 0 AND 100),
  ring1_attendance    INTEGER NOT NULL DEFAULT 0 CHECK (ring1_attendance BETWEEN 0 AND 100),
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_trap_layouts_alliance_baseline
  ON trap_layouts (alliance_id, is_baseline DESC, created_at DESC);
