export type StaffRole = 'developer' | 'admin' | 'viewer' | 'data_entry';

export interface StaffUser {
  id: number;
  username: string;
  fullName: string;
  role: StaffRole;
  isActive: boolean;
  createdAt: string;
  credentialPassword?: string;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface CreateStaffPayload {
  username: string;
  fullName: string;
  password: string;
  role: StaffRole;
}

export interface UpdateStaffPayload {
  id: number;
  username?: string;
  fullName?: string;
  password?: string;
  role?: StaffRole;
  isActive?: boolean;
}
