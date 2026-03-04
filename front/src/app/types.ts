export interface RoleAuthState {
  open: boolean;
  roleId?: number;
  roleName?: string;
  menuIds: number[];
  permissionIds: number[];
}

export interface JobLogState {
  open: boolean;
  id?: number;
  logs: JobLogItem[];
}

export interface JobLogItem {
  id: number;
  status: number;
  response?: string;
  cost?: number;
  createdAt: string;
}
