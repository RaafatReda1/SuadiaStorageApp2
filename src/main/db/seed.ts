import fs from 'node:fs';
import { eq } from 'drizzle-orm';
import { getLiveDb } from './connection';
import { boards, staff } from './schema';
import { encryptCredential, hashPassword } from '../services/authService';
import { importExcelWorkbook } from '../services/excelImportService';

const DEFAULT_STAFF = [
  { username: 'dev', fullName: 'مطور النظام', pass: 'dev1234', role: 'developer' },
  { username: 'admin', fullName: 'مدير المخزون', pass: 'admin1234', role: 'admin' },
  { username: 'entry', fullName: 'مدخل البيانات', pass: 'entry1234', role: 'data_entry' },
  { username: 'viewer', fullName: 'مشاهد التقارير', pass: 'viewer1234', role: 'viewer' },
];

export async function seedInitialData(excelPath: string | null): Promise<void> {
  const db = getLiveDb();
  const existingStaff = db.select().from(staff).all();

  if (existingStaff.length === 0) {
    db.insert(staff)
      .values(
        DEFAULT_STAFF.map((s) => ({
          username: s.username,
          fullName: s.fullName,
          passwordHash: hashPassword(s.pass),
          credentialEnc: encryptCredential(s.pass),
          role: s.role,
          isActive: 1,
        })),
      )
      .run();
  } else {
    for (const def of DEFAULT_STAFF) {
      const row = existingStaff.find((r) => r.username === def.username);
      if (row && !row.credentialEnc) {
        db.update(staff)
          .set({ credentialEnc: encryptCredential(def.pass) })
          .where(eq(staff.id, row.id))
          .run();
      }
    }
  }

  const existingBoards = db.select().from(boards).all();
  if (existingBoards.length === 0 && excelPath && fs.existsSync(excelPath)) {
    try {
      await importExcelWorkbook(excelPath, { replaceExisting: false, staffId: null });
    } catch (err) {
      console.error('Failed to auto-seed from Excel:', err);
    }
  }
}
