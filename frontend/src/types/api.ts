export type UserRole = 'Admin' | 'Staff';

export type RequisitionStatus = 'Pending' | 'Approved' | 'Rejected';

export interface UserInfo {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  token: string;
  user: UserInfo;
}

export interface Item {
  id: string;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  minStock: number;
  isLowStock: boolean;
  updatedAt: string;
}

export interface CreateItemPayload {
  sku: string;
  name: string;
  category: string;
  quantity: number;
  minStock: number;
}

export type UpdateItemPayload = CreateItemPayload;

export interface Requisition {
  id: string;
  itemId: string;
  itemSku: string;
  itemName: string;
  requestedById: string;
  requestedByName: string;
  quantity: number;
  status: RequisitionStatus;
  note: string | null;
  approvedById: string | null;
  approvedByName: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface CreateRequisitionPayload {
  itemId: string;
  quantity: number;
  note?: string;
}
