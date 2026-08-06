import { useState } from 'react';
import { App as AntdApp } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { authApi } from './api/system';
import LoginPage from './pages/auth/LoginPage';
import AdminLayout from './layout/AdminLayout';
import { renderSystemPage } from './pages/system';
import { useMenuTabs } from './app/hooks/useMenuTabs';
import { useSystemBootstrap } from './app/hooks/useSystemBootstrap';
import JobLogModal from './app/components/JobLogModal';
import RoleAuthModal from './app/components/RoleAuthModal';
import type { JobLogState, RoleAuthState } from './app/types';
import { encryptPassword } from './utils/crypto';
import './App.css';

interface RoleAuthRecord {
  id: number;
  name: string;
  menus?: Array<{ id: number }>;
  permissions?: Array<{ id: number }>;
}

export default function App() {
  const { message } = AntdApp.useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [token, setToken] = useState(sessionStorage.getItem('fw_token') || '');
  const [roleAuth, setRoleAuth] = useState<RoleAuthState>({ open: false, menuIds: [], permissionIds: [] });
  const [jobLogState, setJobLogState] = useState<JobLogState>({ open: false, logs: [] });
  const { profile, setProfile, roles, posts, departments, dictTypes, menuTree, sideMenus, permissions } = useSystemBootstrap(token);
  const { activeKey, activeTabKey, tabs, handleChangeMenu, handleCloseTab, resetTabs } = useMenuTabs({
    token,
    sideMenus,
    location,
    navigate,
  });

  const handleLogin = async (payload: { username: string; password: string }) => {
    const encryptedPassword = encryptPassword(payload.password);
    const res = await authApi.login({
      username: payload.username,
      password: encryptedPassword,
    });
    sessionStorage.setItem('fw_token', res.token);
    setToken(res.token);
    message.success('登录成功');
  };

  const handleLogout = async () => {
    await authApi.logout();
    sessionStorage.removeItem('fw_token');
    setToken('');
    setProfile(null);
    resetTabs();
    navigate('/');
    message.success('已退出登录');
  };

  const openRoleAuth = (record: RoleAuthRecord) => {
    setRoleAuth({
      open: true,
      roleId: record.id,
      roleName: record.name,
      menuIds: (record.menus || []).map((item) => item.id),
      permissionIds: (record.permissions || []).map((item) => item.id),
    });
  };

  if (!token) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <>
      <AdminLayout
        activeKey={activeTabKey}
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

      <RoleAuthModal
        state={roleAuth}
        menuTree={menuTree}
        permissions={permissions}
        onChange={setRoleAuth}
        onSuccess={() => message.success('授权成功')}
      />
      <JobLogModal state={jobLogState} onChange={setJobLogState} />
    </>
  );
}
