-- سِفرُ البرقاء — قاعدة البيانات (Cloudflare D1 / SQLite)

CREATE TABLE IF NOT EXISTS poems (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL,
  body        TEXT NOT NULL,
  form        TEXT NOT NULL DEFAULT 'amudi',      -- amudi = عمودي (صدر وعجز) | free = تفعيلة / حر
  meter       TEXT,                               -- البحر
  rhyme       TEXT,                               -- القافية (اسم حرف الرويّ)؛ فارغة = تُستخرج تلقائيًا
  theme       TEXT,                               -- الغرض
  intro       TEXT,                               -- مناسبة القصيدة / تقديم
  written_at  TEXT,                               -- تاريخ الكتابة (نص حر)
  place       TEXT,                               -- مكان الكتابة
  status      TEXT NOT NULL DEFAULT 'published',  -- published | draft
  sort        INTEGER NOT NULL DEFAULT 0,         -- الأعلى يظهر أولاً
  views       INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS poems_order ON poems (status, sort DESC, id DESC);

CREATE TABLE IF NOT EXISTS likes (
  poem_id    INTEGER NOT NULL,
  client_id  TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (poem_id, client_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  poem_id    INTEGER NOT NULL,
  name       TEXT NOT NULL,
  body       TEXT NOT NULL,
  approved   INTEGER NOT NULL DEFAULT 1,
  ip_hash    TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS comments_poem ON comments (poem_id, approved, id);
CREATE INDEX IF NOT EXISTS comments_ip ON comments (ip_hash, created_at);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip_hash TEXT NOT NULL,
  at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS login_attempts_ip ON login_attempts (ip_hash, at);
