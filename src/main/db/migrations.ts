import type Database from 'better-sqlite3';

export const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS staff (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  credential_enc TEXT,
  role TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  avatar_data TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  material_type TEXT NOT NULL DEFAULT 'marble',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS colors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  primary_name TEXT NOT NULL,
  base_hex TEXT NOT NULL,
  pattern_type TEXT NOT NULL DEFAULT 'solid',
  secondary_hex TEXT,
  accent_hex TEXT,
  variants_json TEXT,
  swatch_image_path TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS suppliers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  phone TEXT,
  email TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  client_type TEXT NOT NULL DEFAULT 'client',
  phone TEXT,
  email TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS boards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  material_type TEXT NOT NULL DEFAULT 'marble',
  category_id INTEGER REFERENCES categories(id),
  color_id INTEGER REFERENCES colors(id),
  primary_supplier_id INTEGER REFERENCES suppliers(id),
  length_cm REAL NOT NULL,
  width_cm REAL NOT NULL,
  thickness_cm REAL NOT NULL DEFAULT 1.2,
  default_cost REAL NOT NULL DEFAULT 0,
  default_selling_price REAL NOT NULL DEFAULT 0,
  price_per_meter_1d REAL,
  price_per_sqm_2d REAL,
  opening_balance INTEGER NOT NULL DEFAULT 0,
  whole_qty INTEGER NOT NULL DEFAULT 0,
  reorder_level INTEGER NOT NULL DEFAULT 5,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS board_variants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  board_id INTEGER NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  color_id INTEGER REFERENCES colors(id),
  variant_name TEXT NOT NULL,
  total_meters REAL NOT NULL DEFAULT 0,
  reorder_level_meters REAL NOT NULL DEFAULT 5,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS board_pieces (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  board_id INTEGER NOT NULL REFERENCES boards(id),
  piece_code TEXT NOT NULL UNIQUE,
  original_length_cm REAL NOT NULL,
  original_width_cm REAL NOT NULL,
  remaining_length_cm REAL NOT NULL,
  remaining_width_cm REAL NOT NULL,
  is_partial INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'partial',
  parent_piece_id INTEGER,
  batch_number TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS stock_in (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  movement_code TEXT NOT NULL UNIQUE,
  movement_date TEXT NOT NULL,
  invoice_number TEXT,
  board_id INTEGER NOT NULL REFERENCES boards(id),
  supplier_id INTEGER REFERENCES suppliers(id),
  qty INTEGER NOT NULL,
  cost REAL NOT NULL DEFAULT 0,
  selling_price REAL NOT NULL DEFAULT 0,
  price_per_meter_1d REAL,
  price_per_sqm_2d REAL,
  total_cost REAL NOT NULL DEFAULT 0,
  batch_number TEXT,
  notes TEXT,
  created_by INTEGER REFERENCES staff(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS stock_out (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  movement_code TEXT NOT NULL UNIQUE,
  movement_date TEXT NOT NULL,
  invoice_or_wo_number TEXT,
  board_id INTEGER NOT NULL REFERENCES boards(id),
  client_id INTEGER REFERENCES clients(id),
  out_type TEXT NOT NULL DEFAULT 'sale',
  is_partial INTEGER NOT NULL DEFAULT 0,
  cut_mode TEXT NOT NULL DEFAULT 'whole',
  cut_length_cm REAL,
  cut_width_cm REAL,
  source_piece_id INTEGER,
  created_piece_ids_json TEXT,
  qty REAL NOT NULL DEFAULT 1,
  unit_price REAL NOT NULL DEFAULT 0,
  total_price REAL NOT NULL DEFAULT 0,
  pricing_source TEXT NOT NULL DEFAULT 'whole_board',
  notes TEXT,
  created_by INTEGER REFERENCES staff(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  staff_id INTEGER REFERENCES staff(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  summary_ar TEXT NOT NULL,
  payload_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS app_errors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  severity TEXT NOT NULL,
  source TEXT NOT NULL,
  code TEXT NOT NULL,
  message TEXT NOT NULL,
  stack TEXT,
  context_json TEXT,
  occurrences INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'open',
  last_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

export function runMigrations(sqlite: Database.Database): void {
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');
  sqlite.exec(SCHEMA_SQL);
  const cols = sqlite.pragma('table_info(staff)') as { name: string }[];
  if (!cols.some((c) => c.name === 'credential_enc')) {
    sqlite.exec('ALTER TABLE staff ADD COLUMN credential_enc TEXT');
  }
  if (!cols.some((c) => c.name === 'avatar_data')) {
    sqlite.exec('ALTER TABLE staff ADD COLUMN avatar_data TEXT');
  }
  const pieceCols = sqlite.pragma('table_info(board_pieces)') as { name: string }[];
  if (!pieceCols.some((c) => c.name === 'shape_json')) {
    sqlite.exec('ALTER TABLE board_pieces ADD COLUMN shape_json TEXT');
  }
  const inCols = sqlite.pragma('table_info(stock_in)') as { name: string }[];
  if (!inCols.some((c) => c.name === 'variant_id')) {
    sqlite.exec('ALTER TABLE stock_in ADD COLUMN variant_id INTEGER REFERENCES board_variants(id)');
  }
  if (!inCols.some((c) => c.name === 'meters_qty')) {
    sqlite.exec('ALTER TABLE stock_in ADD COLUMN meters_qty REAL');
  }
  const outCols = sqlite.pragma('table_info(stock_out)') as { name: string }[];
  if (!outCols.some((c) => c.name === 'variant_id')) {
    sqlite.exec('ALTER TABLE stock_out ADD COLUMN variant_id INTEGER REFERENCES board_variants(id)');
  }
  if (!outCols.some((c) => c.name === 'meters_qty')) {
    sqlite.exec('ALTER TABLE stock_out ADD COLUMN meters_qty REAL');
  }
  const varCols = sqlite.pragma('table_info(board_variants)') as { name: string }[];
  if (!varCols.some((c) => c.name === 'reorder_level_meters')) {
    sqlite.exec('ALTER TABLE board_variants ADD COLUMN reorder_level_meters REAL NOT NULL DEFAULT 5');
  }
  const inhFlag = sqlite
    .prepare("SELECT value FROM app_settings WHERE key = 'variants_reorder_inherited_v1'")
    .get() as { value: string } | undefined;
  if (!inhFlag) {
    sqlite.exec(`
      UPDATE board_variants
      SET reorder_level_meters = COALESCE((SELECT b.reorder_level FROM boards b WHERE b.id = board_variants.board_id), 5)
      WHERE reorder_level_meters = 3;
      INSERT OR REPLACE INTO app_settings (key, value) VALUES ('variants_reorder_inherited_v1', '1');
    `);
  }
  const dedupeFlag = sqlite
    .prepare("SELECT value FROM app_settings WHERE key = 'dedupe_colors_v1'")
    .get() as { value: string } | undefined;
  if (!dedupeFlag) {
    const allCols = sqlite
      .prepare('SELECT id, primary_name, swatch_image_path FROM colors ORDER BY (swatch_image_path IS NOT NULL) DESC, id DESC')
      .all() as { id: number; primary_name: string; swatch_image_path: string | null }[];
    const seen = new Map<string, number>();
    for (const c of allCols) {
      const k = c.primary_name.trim().toLowerCase();
      const keeper = seen.get(k);
      if (keeper !== undefined) {
        sqlite.prepare('UPDATE boards SET color_id = ? WHERE color_id = ?').run(keeper, c.id);
        sqlite.prepare('UPDATE board_variants SET color_id = ? WHERE color_id = ?').run(keeper, c.id);
        sqlite.prepare('DELETE FROM colors WHERE id = ?').run(c.id);
      } else {
        seen.set(k, c.id);
      }
    }
    sqlite.exec("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('dedupe_colors_v1', '1');");
  }
  sqlite.exec(`
    INSERT INTO board_variants (board_id, color_id, variant_name, total_meters, reorder_level_meters)
    SELECT b.id, b.color_id, COALESCE(c.primary_name, b.name),
      ROUND(COALESCE(b.whole_qty, 0) * (b.length_cm / 100.0) + COALESCE((
        SELECT SUM(bp.remaining_length_cm / 100.0) FROM board_pieces bp WHERE bp.board_id = b.id AND bp.status = 'partial'
      ), 0), 2),
      COALESCE(b.reorder_level, 5)
    FROM boards b
    LEFT JOIN colors c ON c.id = b.color_id
    WHERE NOT EXISTS (SELECT 1 FROM board_variants bv WHERE bv.board_id = b.id);
  `);
}
