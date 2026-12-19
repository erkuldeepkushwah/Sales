export const ADMIN_UID = 'loIoCM9TIVZC3nWt1fDkCAw78TB2';
export type SalesRole = 'admin' | 'staff';
export type SalesUserStatus = 'active' | 'blocked' | 'removed';

export interface SalesAuthUser {
  id: string;
  name: string;
  mobile: string;
  createdAt: string;
  role: SalesRole;
}
export interface SalesDirectoryUser extends SalesAuthUser {
  status: SalesUserStatus;
  lastSeen: string;
}
