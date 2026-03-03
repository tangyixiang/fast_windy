import { useEffect, useState } from 'react';
import { App as AntdApp, Modal, Select, Table, Tag, Tree, Typography } from 'antd';
import dayjs from 'dayjs';
import { useLocation, useNavigate } from 'react-router-dom';
import { authApi, systemApi } from './api/system';
import type { RawMenuNode } from './api/system';
import type { UserInfo } from './types';
import LoginPage from './pages/auth/LoginPage';
import AdminLayout, { type NavMenuNode } from './layout/AdminLayout';
import { renderSystemPage } from './pages/system';
import type { OptionItem } from './pages/system/types';
import {
  DEFAULT_MENU_KEY,
  getMenuKeyByPath,
  getPathByMenuKey,
  staticMenuTitleMap,
  type MenuKey,
} from './router/menuRoute';
import './App.css';

const { Title } = Typography;

interface RoleAuthState {
  open: boolean;
  roleId?: number;
  roleName?: string;
  menuIds: number[];
  permissionIds: number[];
}

type RawMenuNodeCompat = RawMenuNode & {
  parent_id?: number | null;
};

const componentToPageKeyMap: Record<string, MenuKey> = {
  dashboard: 'dashboard',
  users: 'users',
  departments: 'departments',
  posts: 'posts',
  menus: 'menus',
  roles: 'roles',
  dictTypes: 'dictTypes',
  dictData: 'dictData',
  dicts: 'dictTypes',
  configs: 'configs',
  notices: 'notices',
  operateLogs: 'operateLogs',
  loginLogs: 'loginLogs',
  onlineUsers: 'onlineUsers',
  jobs: 'jobs',
};

function buildMenuTreeFromFlat(list: RawMenuNode[]): RawMenuNode[] {
  const map = new Map<number, RawMenuNodeCompat>();
  const roots: RawMenuNodeCompat[] = [];

  list.forEach((item) => {
    map.set(item.id, { ...item, children: [] });
  });

  map.forEach((item) => {
    const parentId = item.parentId ?? item.parent_id ?? null;
    if (parentId == null || !map.has(parentId)) {
      roots.push(item);
      return;
    }
    map.get(parentId)?.children?.push(item);
  });

  const sortTree = (nodes: RawMenuNodeCompat[]): RawMenuNodeCompat[] =>
    nodes
      .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
      .map((node) => ({ ...node, children: node.children?.length ? sortTree(node.children) : [] }));

  return sortTree(roots) as RawMenuNode[];
}

function normalizeNavMenus(raw: unknown): NavMenuNode[] {
  const source = Array.isArray(raw) ? (raw as RawMenuNode[]) : [];
  if (source.length === 0) {
    return [];
  }

  const tree = source.some((item) => Array.isArray(item.children)) ? source : buildMenuTreeFromFlat(source);

  const mapNode = (node: RawMenuNode): NavMenuNode | null => {
    if (node.type === 2) {
      return null;
    }

    const children = (node.children || [])
      .map((item) => mapNode(item))
      .filter((item): item is NavMenuNode => Boolean(item));

    const component = node.component?.trim() || '';
    const path = node.path?.trim() || '';
    const pageKey = componentToPageKeyMap[component] || (path ? getMenuKeyByPath(path) : null) || null;

    return {
      id: node.id,
      name: node.name,
      icon: node.icon,
      path: node.path,
      component: node.component,
      type: node.type,
      pageKey,
      children,
    };
  };

  return tree
    .map((node) => mapNode(node))
    .filter((item): item is NavMenuNode => Boolean(item));
}

function hasPageKey(nodes: NavMenuNode[], key: MenuKey): boolean {
  for (const node of nodes) {
    if (node.pageKey === key) {
      return true;
    }
    if (node.children?.length && hasPageKey(node.children, key)) {
      return true;
    }
  }
  return false;
}

function getFirstPageKey(nodes: NavMenuNode[]): MenuKey | null {
  for (const node of nodes) {
    if (node.pageKey) {
      return node.pageKey;
    }
    if (node.children?.length) {
      const child = getFirstPageKey(node.children);
      if (child) {
        return child;
      }
    }
  }
  return null;
}

function buildMenuTitleMap(nodes: NavMenuNode[], acc: Partial<Record<MenuKey, string>> = {}) {
  nodes.forEach((node) => {
    if (node.pageKey) {
      acc[node.pageKey as MenuKey] = node.name;
    }
    if (node.children?.length) {
      buildMenuTitleMap(node.children, acc);
    }
  });
  return acc;
}

export default function App() {
  const { message } = AntdApp.useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [token, setToken] = useState(localStorage.getItem('fw_token') || '');
  const [profile, setProfile] = useState<UserInfo | null>(null);
  const [roles, setRoles] = useState<OptionItem[]>([]);
  const [posts, setPosts] = useState<OptionItem[]>([]);
  const [departments, setDepartments] = useState<OptionItem[]>([]);
  const [dictTypes, setDictTypes] = useState<OptionItem[]>([]);
  const [menuTree, setMenuTree] = useState<any[]>([]);
  const [sideMenus, setSideMenus] = useState<NavMenuNode[]>([]);
  const [openTabKeys, setOpenTabKeys] = useState<MenuKey[]>([DEFAULT_MENU_KEY]);
  const [permissions, setPermissions] = useState<Array<{ id: number; name: string }>>([]);
  const [roleAuth, setRoleAuth] = useState<RoleAuthState>({ open: false, menuIds: [], permissionIds: [] });
  const [jobLogState, setJobLogState] = useState<{ open: boolean; id?: number; logs: any[] }>({ open: false, logs: [] });
  const activeKey = getMenuKeyByPath(location.pathname) || DEFAULT_MENU_KEY;
  const menuTitleMap = buildMenuTitleMap(sideMenus);
  const tabs = openTabKeys.map((key) => ({
    key,
    label: menuTitleMap[key] || staticMenuTitleMap[key] || key,
    closable: key !== DEFAULT_MENU_KEY,
  }));

  const boot = async () => {
    if (!token) {
      return;
    }

    const [profileRes, roleRes, postRes, deptRes, dictRes, menusRes, sideMenusRes, permissionsRes] = await Promise.all([
      authApi.profile(),
      systemApi.roles.list({ page: 1, pageSize: 200 }),
      systemApi.posts.list({ page: 1, pageSize: 200 }),
      systemApi.departments.tree(),
      systemApi.dictTypes.list({ page: 1, pageSize: 200 }),
      systemApi.menus.tree(),
      systemApi.menus.current(),
      systemApi.permissions.list(),
    ]);

    setProfile(profileRes as unknown as UserInfo);
    setRoles(((roleRes as any).list || []).map((item: any) => ({ label: item.name, value: item.id })));
    setPosts(((postRes as any).list || []).map((item: any) => ({ label: item.name, value: item.id })));

    const flattenDept = (nodes: any[], acc: OptionItem[] = []): OptionItem[] => {
      nodes.forEach((node) => {
        acc.push({ label: node.name, value: node.id });
        if (node.children?.length) {
          flattenDept(node.children, acc);
        }
      });
      return acc;
    };
    setDepartments(flattenDept((deptRes as any) || []));
    setDictTypes(((dictRes as any).list || []).map((item: any) => ({ label: item.name, value: item.id })));

    const mapTreeData = (nodes: any[]): any[] =>
      nodes.map((node) => ({
        title: node.name,
        key: node.id,
        children: node.children ? mapTreeData(node.children) : undefined,
      }));
    setMenuTree(mapTreeData((menusRes as any) || []));

    const mappedSideMenus = normalizeNavMenus(sideMenusRes);
    setSideMenus(mappedSideMenus);

    setPermissions((permissionsRes as any) || []);
  };

  useEffect(() => {
    void boot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (!token || !activeKey) {
      return;
    }
    setOpenTabKeys((prev) => (prev.includes(activeKey) ? prev : [...prev, activeKey]));
  }, [token, activeKey]);

  useEffect(() => {
    if (!token) {
      return;
    }
    if (getMenuKeyByPath(location.pathname)) {
      return;
    }
    navigate(getPathByMenuKey(DEFAULT_MENU_KEY), { replace: true });
  }, [token, location.pathname, navigate]);

  useEffect(() => {
    if (!token || sideMenus.length === 0 || activeKey === DEFAULT_MENU_KEY) {
      return;
    }
    if (hasPageKey(sideMenus, activeKey)) {
      return;
    }
    const fallback = getFirstPageKey(sideMenus) || DEFAULT_MENU_KEY;
    navigate(getPathByMenuKey(fallback), { replace: true });
  }, [token, sideMenus, activeKey, navigate]);

  const handleLogin = async (payload: { username: string; password: string }) => {
    const res = await authApi.login(payload);
    localStorage.setItem('fw_token', (res as any).token);
    setToken((res as any).token);
    message.success('登录成功');
  };

  const handleLogout = async () => {
    await authApi.logout();
    localStorage.removeItem('fw_token');
    setToken('');
    setProfile(null);
    setOpenTabKeys([DEFAULT_MENU_KEY]);
    navigate('/');
    message.success('已退出登录');
  };

  const openRoleAuth = (record: any) => {
    setRoleAuth({
      open: true,
      roleId: record.id,
      roleName: record.name,
      menuIds: (record.menus || []).map((item: any) => item.id),
      permissionIds: (record.permissions || []).map((item: any) => item.id),
    });
  };

  const handleChangeMenu = (key: MenuKey) => {
    navigate(getPathByMenuKey(key));
  };

  const handleCloseTab = (key: MenuKey) => {
    if (key === DEFAULT_MENU_KEY) {
      return;
    }

    setOpenTabKeys((prev) => {
      const closeIndex = prev.indexOf(key);
      if (closeIndex === -1) {
        return prev;
      }

      const next = prev.filter((item) => item !== key);
      if (activeKey === key) {
        const fallback = next[closeIndex - 1] || next[closeIndex] || DEFAULT_MENU_KEY;
        navigate(getPathByMenuKey(fallback));
      }
      return next;
    });
  };

  if (!token) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <>
      <AdminLayout
        activeKey={activeKey}
        menus={sideMenus}
        tabs={tabs}
        onChangeMenu={handleChangeMenu}
        onChangeTab={handleChangeMenu}
        onCloseTab={handleCloseTab}
        onLogout={() => void handleLogout()}
        username={profile?.nickname || profile?.username}
      >
        {renderSystemPage(activeKey, {
          roles,
          posts,
          departments,
          dictTypes,
          openRoleAuth,
          setJobLogState,
          profile,
        })}
      </AdminLayout>

      <Modal
        title={`角色授权 - ${roleAuth.roleName || ''}`}
        open={roleAuth.open}
        onCancel={() => setRoleAuth((prev) => ({ ...prev, open: false }))}
        onOk={async () => {
          if (!roleAuth.roleId) {
            return;
          }
          await systemApi.roles.assignMenus(roleAuth.roleId, {
            menuIds: roleAuth.menuIds,
            permissionIds: roleAuth.permissionIds,
          });
          message.success('授权成功');
          setRoleAuth((prev) => ({ ...prev, open: false }));
        }}
        width={920}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div>
            <Title level={5}>菜单权限</Title>
            <Tree
              checkable
              checkedKeys={roleAuth.menuIds}
              treeData={menuTree}
              onCheck={(keys) => {
                const values = Array.isArray(keys) ? keys : keys.checked;
                setRoleAuth((prev) => ({ ...prev, menuIds: values as number[] }));
              }}
            />
          </div>
          <div>
            <Title level={5}>按钮权限</Title>
            <Select
              mode="multiple"
              style={{ width: '100%' }}
              value={roleAuth.permissionIds}
              onChange={(value) => setRoleAuth((prev) => ({ ...prev, permissionIds: value as number[] }))}
              options={permissions.map((item) => ({ label: item.name, value: item.id }))}
            />
          </div>
        </div>
      </Modal>

      <Modal title="任务执行日志" open={jobLogState.open} onCancel={() => setJobLogState({ open: false, logs: [] })} footer={null} width={900}>
        <Table
          rowKey="id"
          dataSource={jobLogState.logs}
          pagination={false}
          columns={[
            { title: '状态', dataIndex: 'status', render: (v: number) => (v === 0 ? <Tag color="success">成功</Tag> : <Tag color="error">失败</Tag>) },
            { title: '消息', dataIndex: 'response', ellipsis: true },
            { title: '耗时(ms)', dataIndex: 'cost', width: 120 },
            { title: '执行时间', dataIndex: 'createdAt', width: 180, render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm:ss') },
          ]}
        />
      </Modal>
    </>
  );
}
