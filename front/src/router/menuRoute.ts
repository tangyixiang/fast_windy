export type MenuKey =
  | 'dashboard'
  | 'users'
  | 'departments'
  | 'posts'
  | 'menus'
  | 'roles'
  | 'dictTypes'
  | 'dictData'
  | 'configs'
  | 'notices'
  | 'operateLogs'
  | 'loginLogs'
  | 'onlineUsers'
  | 'jobs';

export const DEFAULT_MENU_KEY: MenuKey = 'dashboard';

export const menuKeyToPathMap: Record<MenuKey, string> = {
  dashboard: '/dashboard',
  users: '/system/users',
  departments: '/system/departments',
  posts: '/system/posts',
  menus: '/system/menus',
  roles: '/system/roles',
  dictTypes: '/system/dict-types',
  dictData: '/system/dict-data',
  configs: '/system/configs',
  notices: '/system/notices',
  operateLogs: '/system/operate-logs',
  loginLogs: '/system/login-logs',
  onlineUsers: '/system/online-users',
  jobs: '/system/jobs',
};

export const pathToMenuKeyMap: Record<string, MenuKey> = Object.entries(menuKeyToPathMap).reduce(
  (acc, [key, path]) => {
    acc[path] = key as MenuKey;
    return acc;
  },
  {} as Record<string, MenuKey>,
);

const aliasPathToMenuKeyMap: Record<string, MenuKey> = {
  '/system/dicts': 'dictTypes',
};

function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') {
    return '/';
  }
  const trimmed = pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  return trimmed || '/';
}

export function getMenuKeyByPath(pathname: string): MenuKey | null {
  const normalizedPath = normalizePathname(pathname);
  if (normalizedPath === '/') {
    return DEFAULT_MENU_KEY;
  }
  return pathToMenuKeyMap[normalizedPath] || aliasPathToMenuKeyMap[normalizedPath] || null;
}

export function getPathByMenuKey(key: MenuKey): string {
  return menuKeyToPathMap[key] || menuKeyToPathMap[DEFAULT_MENU_KEY];
}

export const staticMenuTitleMap: Record<MenuKey, string> = {
  dashboard: '工作台',
  users: '用户管理',
  departments: '部门管理',
  posts: '岗位管理',
  menus: '菜单管理',
  roles: '角色管理',
  dictTypes: '字典类型',
  dictData: '字典数据',
  configs: '参数配置',
  notices: '通知公告',
  operateLogs: '操作日志',
  loginLogs: '登录日志',
  onlineUsers: '在线用户',
  jobs: '定时任务',
};
