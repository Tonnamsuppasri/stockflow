import type {
  AuthResponse,
  CreateItemPayload,
  CreateRequisitionPayload,
  Item,
  Requisition,
  RequisitionStatus,
  UpdateItemPayload,
  UserInfo,
} from '../types/api';

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:5000';
const TOKEN_KEY = 'stockflow_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function parseErrorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== 'object') {
    return fallback;
  }

  const record = data as Record<string, unknown>;
  if (typeof record.message === 'string' && record.message.trim().length > 0) {
    return record.message;
  }

  // Handle ASP.NET Core ValidationProblemDetails shape
  if (record.errors && typeof record.errors === 'object') {
    const messages = Object.values(record.errors as Record<string, unknown>)
      .flatMap((value) => (Array.isArray(value) ? value : [value]))
      .filter((value): value is string => typeof value === 'string');
    if (messages.length > 0) {
      return messages.join(' ');
    }
  }

  if (typeof record.title === 'string' && record.title.trim().length > 0) {
    return record.title;
  }

  return fallback;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      // Response body may be empty (e.g. 401/403)
    }

    const fallback =
      response.status === 401
        ? 'Session expired or invalid credentials.'
        : response.status === 403
          ? 'You do not have permission to perform this action.'
          : `Request failed (${response.status}).`;

    throw new ApiError(parseErrorMessage(data, fallback), response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const authApi = {
  login: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (name: string, email: string, password: string) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),

  me: () => request<UserInfo>('/api/auth/me'),
};

export interface ItemQuery {
  search?: string;
  category?: string;
  lowStockOnly?: boolean;
}

export const itemsApi = {
  getAll: (query: ItemQuery = {}) => {
    const params = new URLSearchParams();
    if (query.search?.trim()) params.set('search', query.search.trim());
    if (query.category?.trim()) params.set('category', query.category.trim());
    if (query.lowStockOnly) params.set('lowStockOnly', 'true');
    const qs = params.toString();
    return request<Item[]>(`/api/items${qs ? `?${qs}` : ''}`);
  },

  create: (payload: CreateItemPayload) =>
    request<Item>('/api/items', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: UpdateItemPayload) =>
    request<Item>(`/api/items/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  remove: (id: string) =>
    request<void>(`/api/items/${id}`, {
      method: 'DELETE',
    }),
};

export const requisitionsApi = {
  getAll: (status?: RequisitionStatus | 'All') => {
    const qs = status && status !== 'All' ? `?status=${encodeURIComponent(status)}` : '';
    return request<Requisition[]>(`/api/requisitions${qs}`);
  },

  create: (payload: CreateRequisitionPayload) =>
    request<Requisition>('/api/requisitions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  approve: (id: string, note?: string) =>
    request<Requisition>(`/api/requisitions/${id}/approve`, {
      method: 'PATCH',
      body: JSON.stringify({ note: note?.trim() || undefined }),
    }),

  reject: (id: string, note?: string) =>
    request<Requisition>(`/api/requisitions/${id}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ note: note?.trim() || undefined }),
    }),

  exportCsv: async () => {
    const token = getToken();
    const response = await fetch(`${API_BASE_URL}/api/requisitions/export`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    if (!response.ok) {
      throw new ApiError(`Failed to export CSV (${response.status}).`, response.status);
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'requisitions.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
