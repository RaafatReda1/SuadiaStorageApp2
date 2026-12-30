import {
  sqliteTable,
  integer,
  text,
  real,
} from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const staff = sqliteTable('staff', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  fullName: text('full_name').notNull(),
  passwordHash: text('password_hash').notNull(),
  credentialEnc: text('credential_enc'),
  role: text('role').notNull(),
  isActive: integer('is_active').notNull().default(1),
  avatarData: text('avatar_data'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const categories = sqliteTable('categories', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  materialType: text('material_type').notNull().default('marble'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const colors = sqliteTable('colors', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  primaryName: text('primary_name').notNull(),
  baseHex: text('base_hex').notNull(),
  patternType: text('pattern_type').notNull().default('solid'),
  secondaryHex: text('secondary_hex'),
  accentHex: text('accent_hex'),
  variantsJson: text('variants_json'),
  swatchImagePath: text('swatch_image_path'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const suppliers = sqliteTable('suppliers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  phone: text('phone'),
  email: text('email'),
  notes: text('notes'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const clients = sqliteTable('clients', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  clientType: text('client_type').notNull().default('client'),
  phone: text('phone'),
  email: text('email'),
  notes: text('notes'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const boards = sqliteTable('boards', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  skuCode: text('sku_code').notNull().unique(),
  name: text('name').notNull(),
  materialType: text('material_type').notNull().default('marble'),
  categoryId: integer('category_id').references(() => categories.id),
  colorId: integer('color_id').references(() => colors.id),
  primarySupplierId: integer('primary_supplier_id').references(
    () => suppliers.id,
  ),
  lengthCm: real('length_cm').notNull(),
  widthCm: real('width_cm').notNull(),
  thicknessCm: real('thickness_cm').notNull().default(1.2),
  defaultCost: real('default_cost').notNull().default(0),
  defaultSellingPrice: real('default_selling_price').notNull().default(0),
  pricePerMeter1d: real('price_per_meter_1d'),
  pricePerSqm2d: real('price_per_sqm_2d'),
  openingBalance: integer('opening_balance').notNull().default(0),
  wholeQty: integer('whole_qty').notNull().default(0),
  reorderLevel: real('reorder_level').notNull().default(5),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const boardVariants = sqliteTable('board_variants', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  boardId: integer('board_id')
    .notNull()
    .references(() => boards.id, { onDelete: 'cascade' }),
  colorId: integer('color_id').references(() => colors.id),
  variantName: text('variant_name').notNull(),
  totalMeters: real('total_meters').notNull().default(0),
  reorderLevelMeters: real('reorder_level_meters').notNull().default(5),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`),
  updatedAt: text('updated_at')
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const boardPieces = sqliteTable('board_pieces', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  boardId: integer('board_id')
    .notNull()
    .references(() => boards.id),
  pieceCode: text('piece_code').notNull().unique(),
  originalLengthCm: real('original_length_cm').notNull(),
  originalWidthCm: real('original_width_cm').notNull(),
  remainingLengthCm: real('remaining_length_cm').notNull(),
  remainingWidthCm: real('remaining_width_cm').notNull(),
  isPartial: integer('is_partial').notNull().default(1),
  status: text('status').notNull().default('partial'),
  parentPieceId: integer('parent_piece_id'),
  batchNumber: text('batch_number'),
  notes: text('notes'),
  shapeJson: text('shape_json'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`),
  updatedAt: text('updated_at')
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const stockIn = sqliteTable('stock_in', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  movementCode: text('movement_code').notNull().unique(),
  movementDate: text('movement_date').notNull(),
  invoiceNumber: text('invoice_number'),
  boardId: integer('board_id')
    .notNull()
    .references(() => boards.id),
  variantId: integer('variant_id').references(() => boardVariants.id),
  supplierId: integer('supplier_id').references(() => suppliers.id),
  qty: integer('qty').notNull(),
  metersQty: real('meters_qty'),
  cost: real('cost').notNull().default(0),
  sellingPrice: real('selling_price').notNull().default(0),
  pricePerMeter1d: real('price_per_meter_1d'),
  pricePerSqm2d: real('price_per_sqm_2d'),
  totalCost: real('total_cost').notNull().default(0),
  batchNumber: text('batch_number'),
  notes: text('notes'),
  createdBy: integer('created_by').references(() => staff.id),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const stockOut = sqliteTable('stock_out', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  movementCode: text('movement_code').notNull().unique(),
  movementDate: text('movement_date').notNull(),
  invoiceOrWoNumber: text('invoice_or_wo_number'),
  boardId: integer('board_id')
    .notNull()
    .references(() => boards.id),
  variantId: integer('variant_id').references(() => boardVariants.id),
  clientId: integer('client_id').references(() => clients.id),
  outType: text('out_type').notNull().default('sale'),
  isPartial: integer('is_partial').notNull().default(0),
  cutMode: text('cut_mode').notNull().default('whole'),
  cutLengthCm: real('cut_length_cm'),
  cutWidthCm: real('cut_width_cm'),
  sourcePieceId: integer('source_piece_id'),
  createdPieceIdsJson: text('created_piece_ids_json'),
  qty: real('qty').notNull().default(1),
  metersQty: real('meters_qty'),
  unitPrice: real('unit_price').notNull().default(0),
  totalPrice: real('total_price').notNull().default(0),
  pricingSource: text('pricing_source').notNull().default('whole_board'),
  notes: text('notes'),
  createdBy: integer('created_by').references(() => staff.id),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const auditLogs = sqliteTable('audit_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  staffId: integer('staff_id').references(() => staff.id),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  summaryAr: text('summary_ar').notNull(),
  payloadJson: text('payload_json'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const appErrors = sqliteTable('app_errors', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  severity: text('severity').notNull(),
  source: text('source').notNull(),
  code: text('code').notNull(),
  message: text('message').notNull(),
  stack: text('stack'),
  contextJson: text('context_json'),
  occurrences: integer('occurrences').notNull().default(1),
  status: text('status').notNull().default('open'),
  lastSeenAt: text('last_seen_at')
    .notNull()
    .default(sql`(datetime('now'))`),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const appSettings = sqliteTable('app_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});
