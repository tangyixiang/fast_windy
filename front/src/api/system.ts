import client from './client';
import type { UserInfo } from '../types';

export interface RawMenuNode {
  id: number;
  parentId?: number | null;
  name: string;
  icon?: string | null;
  path?: string | null;
  component?: string | null;
  type?: number;
  sort?: number;
  children?: RawMenuNode[];
}

export const authApi = {
  login: (payload: { username: string; password: string }) =>
    client.post<{ token: string }>('/auth/login', payload),
  profile: () => client.get<UserInfo>('/auth/profile'),
  logout: () => client.post('/auth/logout'),
};

export const systemApi = {
  users: {
    list: (params: Record<string, unknown>) => client.get('/system/users', { params }),
    create: (data: Record<string, unknown>) => client.post('/system/users', data),
    update: (id: number, data: Record<string, unknown>) => client.put(`/system/users/${id}`, data),
    remove: (id: number) => client.delete(`/system/users/${id}`),
    status: (id: number, status: number) => client.patch(`/system/users/${id}/status`, { status }),
    resetPassword: (id: number, password: string) =>
      client.patch(`/system/users/${id}/reset-password`, { password }),
    resetPasswordBatch: (userIds: number[], password: string) =>
      client.patch('/system/users/reset-password/batch', { userIds, password }),
    uploadAvatar: (filename: string, contentBase64: string) =>
      client.post('/system/users/upload-avatar', { filename, contentBase64 }),
  },
  departments: {
    tree: () => client.get('/system/departments/tree'),
    create: (data: Record<string, unknown>) => client.post('/system/departments', data),
    update: (id: number, data: Record<string, unknown>) => client.put(`/system/departments/${id}`, data),
    remove: (id: number) => client.delete(`/system/departments/${id}`),
  },
  posts: {
    list: (params: Record<string, unknown>) => client.get('/system/posts', { params }),
    create: (data: Record<string, unknown>) => client.post('/system/posts', data),
    update: (id: number, data: Record<string, unknown>) => client.put(`/system/posts/${id}`, data),
    remove: (id: number) => client.delete(`/system/posts/${id}`),
    status: (id: number, status: number) => client.patch(`/system/posts/${id}/status`, { status }),
  },
  menus: {
    current: () => client.get<RawMenuNode[]>('/menus'),
    tree: () => client.get<RawMenuNode[]>('/system/menus/tree'),
    create: (data: Record<string, unknown>) => client.post('/system/menus', data),
    update: (id: number, data: Record<string, unknown>) => client.put(`/system/menus/${id}`, data),
    remove: (id: number) => client.delete(`/system/menus/${id}`),
  },
  roles: {
    list: (params: Record<string, unknown>) => client.get('/system/roles', { params }),
    create: (data: Record<string, unknown>) => client.post('/system/roles', data),
    update: (id: number, data: Record<string, unknown>) => client.put(`/system/roles/${id}`, data),
    remove: (id: number) => client.delete(`/system/roles/${id}`),
    assignMenus: (id: number, data: { menuIds: number[]; permissionIds: number[] }) =>
      client.patch(`/system/roles/${id}/menus`, data),
    updateDataScope: (id: number, dataScope: number) =>
      client.patch(`/system/roles/${id}/data-scope`, { dataScope }),
  },
  permissions: {
    list: () => client.get('/system/permissions'),
  },
  dictTypes: {
    list: (params: Record<string, unknown>) => client.get('/system/dict/types', { params }),
    create: (data: Record<string, unknown>) => client.post('/system/dict/types', data),
    update: (id: number, data: Record<string, unknown>) => client.put(`/system/dict/types/${id}`, data),
    remove: (id: number) => client.delete(`/system/dict/types/${id}`),
  },
  dict: {
    all: () => client.get('/system/dict/all'),
  },
  dictData: {
    list: (params: Record<string, unknown>) => client.get('/system/dict/data', { params }),
    create: (data: Record<string, unknown>) => client.post('/system/dict/data', data),
    update: (id: number, data: Record<string, unknown>) => client.put(`/system/dict/data/${id}`, data),
    remove: (id: number) => client.delete(`/system/dict/data/${id}`),
  },
  configs: {
    list: (params: Record<string, unknown>) => client.get('/system/configs', { params }),
    create: (data: Record<string, unknown>) => client.post('/system/configs', data),
    update: (id: number, data: Record<string, unknown>) => client.put(`/system/configs/${id}`, data),
    remove: (id: number) => client.delete(`/system/configs/${id}`),
  },
  notices: {
    list: (params: Record<string, unknown>) => client.get('/system/notices', { params }),
    create: (data: Record<string, unknown>) => client.post('/system/notices', data),
    update: (id: number, data: Record<string, unknown>) => client.put(`/system/notices/${id}`, data),
    remove: (id: number) => client.delete(`/system/notices/${id}`),
    status: (id: number, status: number) => client.patch(`/system/notices/${id}/status`, { status }),
  },
  logs: {
    operate: (params: Record<string, unknown>) => client.get('/system/logs/operate', { params }),
    login: (params: Record<string, unknown>) => client.get('/system/logs/login', { params }),
  },
  onlineUsers: {
    list: (params: Record<string, unknown>) => client.get('/system/online-users', { params }),
    remove: (token: string) => client.post('/system/online-users/logout', { token }),
  },
  jobs: {
    list: (params: Record<string, unknown>) => client.get('/system/jobs', { params }),
    create: (data: Record<string, unknown>) => client.post('/system/jobs', data),
    update: (id: number, data: Record<string, unknown>) => client.put(`/system/jobs/${id}`, data),
    remove: (id: number) => client.delete(`/system/jobs/${id}`),
    status: (id: number, status: number) => client.patch(`/system/jobs/${id}/status`, { status }),
    run: (id: number) => client.post(`/system/jobs/${id}/run`),
    logs: (id: number, params: Record<string, unknown>) => client.get(`/system/jobs/${id}/logs`, { params }),
  },
};
