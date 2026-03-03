export interface ApiResponse<T = any> {
  code: number;
  msg: string;
  data: T;
  timestamp: number;
}

export interface PageResult<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface UserInfo {
  id: number;
  username: string;
  nickname?: string;
  email?: string;
  phone?: string;
  status: number;
  deptId?: number | null;
  roleId: number;
  role?: { id: number; name: string; code: string };
  dept?: { id: number; name: string };
  posts?: Array<{ id: number; name: string }>;
  createdAt: string;
}

export interface BaseEntity {
  id: number;
  createdAt: string;
  updatedAt?: string;
}

export interface Option {
  label: string;
  value: number;
}
