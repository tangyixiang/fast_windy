import { useEffect, useState } from 'react';
import { App as AntdApp, Modal, Select, Table, Tag, Tree, Typography } from 'antd';
import dayjs from 'dayjs';
import { authApi, systemApi } from './api/system';
import type { UserInfo } from './types';
import LoginPage from './pages/auth/LoginPage';
import AdminLayout, { type MenuKey } from './layout/AdminLayout';
import { renderSystemPage } from './pages/system';
import type { OptionItem } from './pages/system/types';
import './App.css';

const { Title } = Typography;

interface RoleAuthState {
  open: boolean;
  roleId?: number;
  roleName?: string;
  menuIds: number[];
  permissionIds: number[];
}

export default function App() {
  const { message } = AntdApp.useApp();
  const [token, setToken] = useState(localStorage.getItem('fw_token') || '');
  const [activeKey, setActiveKey] = useState<MenuKey>('dashboard');
  const [profile, setProfile] = useState<UserInfo | null>(null);
  const [roles, setRoles] = useState<OptionItem[]>([]);
  const [posts, setPosts] = useState<OptionItem[]>([]);
  const [departments, setDepartments] = useState<OptionItem[]>([]);
  const [dictTypes, setDictTypes] = useState<OptionItem[]>([]);
  const [menuTree, setMenuTree] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<Array<{ id: number; name: string }>>([]);
  const [roleAuth, setRoleAuth] = useState<RoleAuthState>({ open: false, menuIds: [], permissionIds: [] });
  const [jobLogState, setJobLogState] = useState<{ open: boolean; id?: number; logs: any[] }>({ open: false, logs: [] });

  const boot = async () => {
    if (!token) {
      return;
    }

    const [profileRes, roleRes, postRes, deptRes, dictRes, menusRes, permissionsRes] = await Promise.all([
      authApi.profile(),
      systemApi.roles.list({ page: 1, pageSize: 200 }),
      systemApi.posts.list({ page: 1, pageSize: 200 }),
      systemApi.departments.tree(),
      systemApi.dictTypes.list({ page: 1, pageSize: 200 }),
      systemApi.menus.tree(),
      systemApi.permissions.list(),
    ]);

    setProfile(profileRes as UserInfo);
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
    setPermissions((permissionsRes as any) || []);
  };

  useEffect(() => {
    void boot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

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

  if (!token) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <>
      <AdminLayout
        activeKey={activeKey}
        onChangeMenu={setActiveKey}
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
