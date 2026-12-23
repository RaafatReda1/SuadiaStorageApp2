import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { getLiveDb, getReadDb } from '../db/connection';
import { staff } from '../db/schema';
import { writeAuditLog } from '../db/helpers';
import type {
  CreateStaffPayload,
  LoginPayload,
  StaffRole,
  StaffUser,
  UpdateStaffPayload,
} from '../../shared/types/auth';

let currentUser: StaffUser | null = null;
const CRED_KEY = crypto.createHash('sha256').update('sdn-storage-local-key-v1').digest();

export function encryptCredential(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', CRED_KEY, iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
}

export function decryptCredential(stored: string | null): string | undefined {
  if (!stored) return undefined;
  try {
    const [ivHex, tagHex, encHex] = stored.split(':');
    if (!ivHex || !tagHex || !encHex) return undefined;
    const decipher = crypto.createDecipheriv('aes-256-gcm', CRED_KEY, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    return Buffer.concat([decipher.update(Buffer.from(encHex, 'hex')), decipher.final()]).toString('utf8');
  } catch {
    return undefined;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hexHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function sanitizeAvatarData(val: string | null | undefined): string | null | undefined {
  if (val === undefined) return undefined;
  if (val === null || val === '') return null;
  if (!val.startsWith('data:image/') || val.length > 250_000) {
    throw new Error('صيغة أو حجم الصورة غير مدعوم');
  }
  return val;
}

function toPublicUser(row: typeof staff.$inferSelect, includeCred = false): StaffUser {
  const user: StaffUser = {
    id: row.id,
    username: row.username,
    fullName: row.fullName,
    role: row.role as StaffRole,
    isActive: row.isActive === 1,
    avatarData: row.avatarData ?? null,
    createdAt: row.createdAt,
  };
  if (includeCred) {
    user.credentialPassword = decryptCredential(row.credentialEnc);
  }
  return user;
}

export function getCurrentUser(): StaffUser | null {
  return currentUser;
}

export function requireAuth(): StaffUser {
  if (!currentUser) throw new Error('يرجى تسجيل الدخول أولاً');
  return currentUser;
}

export function requireRole(allowed: StaffRole[]): StaffUser {
  const user = requireAuth();
  if (!allowed.includes(user.role)) throw new Error('ليس لديك صلاحية تنفيذ هذا الإجراء');
  return user;
}

export function login(payload: LoginPayload): StaffUser {
  const username = payload.username.trim().toLowerCase();
  const rows = getLiveDb().select().from(staff).where(eq(staff.username, username)).all();
  if (rows.length === 0) throw new Error('اسم المستخدم أو كلمة المرور غير صحيحة');
  const userRow = rows[0];
  if (userRow.isActive !== 1) throw new Error('هذا الحساب معطّل. يرجى مراجعة المدير.');
  if (!verifyPassword(payload.password, userRow.passwordHash)) {
    throw new Error('اسم المستخدم أو كلمة المرور غير صحيحة');
  }
  currentUser = toPublicUser(userRow);
  writeAuditLog({
    staffId: currentUser.id,
    action: 'login',
    entityType: 'staff',
    entityId: currentUser.id,
    summaryAr: `تسجيل دخول المستخدم ${currentUser.fullName}`,
  });
  return currentUser;
}

export function logout(): void {
  if (currentUser) {
    writeAuditLog({
      staffId: currentUser.id,
      action: 'logout',
      entityType: 'staff',
      entityId: currentUser.id,
      summaryAr: `تسجيل خروج المستخدم ${currentUser.fullName}`,
    });
  }
  currentUser = null;
}

export function listStaff(): StaffUser[] {
  const actor = requireRole(['developer', 'admin']);
  const rows = getReadDb().select().from(staff).all();
  const visible = actor.role === 'developer' ? rows : rows.filter((r) => r.role !== 'developer');
  return visible.map((r) => toPublicUser(r, true));
}

export function createStaff(payload: CreateStaffPayload): StaffUser {
  const actor = requireRole(['developer', 'admin']);
  if (payload.role === 'developer' && actor.role !== 'developer') {
    throw new Error('المطور فقط يمكنه إنشاء حساب مطور');
  }
  const username = payload.username.trim().toLowerCase();
  if (!username || payload.password.length < 4) {
    throw new Error('يرجى إدخال اسم مستخدم وكلمة مرور لا تقل عن 4 أحرف');
  }
  const existing = getLiveDb().select().from(staff).where(eq(staff.username, username)).all();
  if (existing.length > 0) throw new Error('اسم المستخدم مستخدم بالفعل');
  const inserted = getLiveDb()
    .insert(staff)
    .values({
      username,
      fullName: payload.fullName.trim(),
      passwordHash: hashPassword(payload.password),
      credentialEnc: encryptCredential(payload.password),
      role: payload.role,
      isActive: 1,
      avatarData: sanitizeAvatarData(payload.avatarData) ?? null,
    })
    .returning()
    .get();
  writeAuditLog({
    staffId: actor.id,
    action: 'staff_create',
    entityType: 'staff',
    entityId: inserted.id,
    summaryAr: `إنشاء حساب جديد: ${inserted.fullName} (${inserted.role})`,
  });
  return toPublicUser(inserted, true);
}

export function updateStaff(payload: UpdateStaffPayload): StaffUser {
  const actor = requireRole(['developer', 'admin']);
  const target = getLiveDb().select().from(staff).where(eq(staff.id, payload.id)).get();
  if (!target) throw new Error('الحساب غير موجود');

  if (target.role === 'developer' && actor.role !== 'developer') {
    throw new Error('لا يمكن تعديل حساب المطور إلا من المطور نفسه');
  }
  if (payload.role === 'developer' && actor.role !== 'developer') {
    throw new Error('المطور فقط يمكنه ترقية مستخدم إلى دور مطور');
  }

  const updates: Partial<typeof staff.$inferInsert> = {};
  if (payload.username !== undefined) {
    const cleanUsername = payload.username.trim().toLowerCase();
    if (!cleanUsername) throw new Error('اسم المستخدم مطلوب');
    if (cleanUsername !== target.username) {
      const taken = getLiveDb().select().from(staff).where(eq(staff.username, cleanUsername)).get();
      if (taken && taken.id !== target.id) throw new Error('اسم المستخدم مستخدم بالفعل');
      updates.username = cleanUsername;
    }
  }
  if (payload.fullName !== undefined) updates.fullName = payload.fullName.trim();
  if (payload.role !== undefined) updates.role = payload.role;
  if (payload.isActive !== undefined) updates.isActive = payload.isActive ? 1 : 0;
  if (payload.avatarData !== undefined) {
    updates.avatarData = sanitizeAvatarData(payload.avatarData) ?? null;
  }
  if (payload.password && payload.password.length >= 4) {
    updates.passwordHash = hashPassword(payload.password);
    updates.credentialEnc = encryptCredential(payload.password);
  }

  const updated = getLiveDb()
    .update(staff)
    .set(updates)
    .where(eq(staff.id, payload.id))
    .returning()
    .get();

  if (currentUser && currentUser.id === updated.id) {
    currentUser = toPublicUser(updated);
  }
  writeAuditLog({
    staffId: actor.id,
    action: 'staff_update',
    entityType: 'staff',
    entityId: updated.id,
    summaryAr: `تعديل بيانات الحساب: ${updated.fullName} (${updated.username})`,
  });
  return toPublicUser(updated, true);
}

export function updateMyAvatar(avatarData: string | null): StaffUser {
  const actor = requireAuth();
  const clean = sanitizeAvatarData(avatarData) ?? null;
  const updated = getLiveDb()
    .update(staff)
    .set({ avatarData: clean })
    .where(eq(staff.id, actor.id))
    .returning()
    .get();
  if (!updated) throw new Error('الحساب غير موجود');
  currentUser = toPublicUser(updated);
  writeAuditLog({
    staffId: actor.id,
    action: 'avatar_update',
    entityType: 'staff',
    entityId: updated.id,
    summaryAr: `تحديث الصورة الشخصية: ${updated.fullName}`,
  });
  return currentUser;
}
