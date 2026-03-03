import type { MenuKey } from '../../layout/AdminLayout';
import type { PageContext } from './types';
import DashboardPage from '../dashboard/DashboardPage';
import UserPage from './UserPage';
import DepartmentPage from './DepartmentPage';
import PostPage from './PostPage';
import MenuPage from './MenuPage';
import RolePage from './RolePage';
import DictTypePage from './DictTypePage';
import DictDataPage from './DictDataPage';
import ConfigPage from './ConfigPage';
import NoticePage from './NoticePage';
import OperateLogPage from './OperateLogPage';
import LoginLogPage from './LoginLogPage';
import OnlineUserPage from './OnlineUserPage';
import JobPage from './JobPage';

export function renderSystemPage(activeKey: MenuKey, ctx: PageContext) {
  switch (activeKey) {
    case 'dashboard':
      return <DashboardPage {...ctx} />;
    case 'users':
      return <UserPage {...ctx} />;
    case 'departments':
      return <DepartmentPage />;
    case 'posts':
      return <PostPage />;
    case 'menus':
      return <MenuPage />;
    case 'roles':
      return <RolePage {...ctx} />;
    case 'dictTypes':
      return <DictTypePage />;
    case 'dictData':
      return <DictDataPage {...ctx} />;
    case 'configs':
      return <ConfigPage />;
    case 'notices':
      return <NoticePage />;
    case 'operateLogs':
      return <OperateLogPage />;
    case 'loginLogs':
      return <LoginLogPage />;
    case 'onlineUsers':
      return <OnlineUserPage />;
    case 'jobs':
      return <JobPage {...ctx} />;
    default:
      return <DashboardPage {...ctx} />;
  }
}
