import { BellOutlined, DatabaseOutlined, DeploymentUnitOutlined, FileTextOutlined, LaptopOutlined, LogoutOutlined, NotificationOutlined, ScheduleOutlined, SettingOutlined, TeamOutlined, UnorderedListOutlined, UserOutlined } from '@ant-design/icons';
import { Button, Layout, Menu, Space, Typography } from 'antd';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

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

const items = [
  { key: 'dashboard', icon: <LaptopOutlined />, label: '工作台' },
  { key: 'users', icon: <UserOutlined />, label: '用户管理' },
  { key: 'departments', icon: <DeploymentUnitOutlined />, label: '部门管理' },
  { key: 'posts', icon: <TeamOutlined />, label: '岗位管理' },
  { key: 'menus', icon: <UnorderedListOutlined />, label: '菜单管理' },
  { key: 'roles', icon: <SettingOutlined />, label: '角色管理' },
  { key: 'dictTypes', icon: <DatabaseOutlined />, label: '字典类型' },
  { key: 'dictData', icon: <DatabaseOutlined />, label: '字典数据' },
  { key: 'configs', icon: <FileTextOutlined />, label: '参数管理' },
  { key: 'notices', icon: <NotificationOutlined />, label: '通知公告' },
  { key: 'operateLogs', icon: <FileTextOutlined />, label: '操作日志' },
  { key: 'loginLogs', icon: <FileTextOutlined />, label: '登录日志' },
  { key: 'onlineUsers', icon: <TeamOutlined />, label: '在线用户' },
  { key: 'jobs', icon: <ScheduleOutlined />, label: '定时任务' },
];

interface Props {
  activeKey: MenuKey;
  username?: string;
  onChangeMenu: (key: MenuKey) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function AdminLayout({ activeKey, username, onChangeMenu, onLogout, children }: Props) {
  return (
    <Layout className="shell-layout">
      <Sider width={240} className="shell-sider">
        <div className="brand">FAST WINDY</div>
        <Menu theme="dark" mode="inline" selectedKeys={[activeKey]} items={items} onClick={({ key }) => onChangeMenu(key as MenuKey)} />
      </Sider>
      <Layout>
        <Header className="shell-header">
          <Space size={16}>
            <BellOutlined className="header-icon" />
            <Text>{username}</Text>
            <Button type="text" icon={<LogoutOutlined />} onClick={onLogout}>退出</Button>
          </Space>
        </Header>
        <Content className="shell-content">{children}</Content>
      </Layout>
    </Layout>
  );
}
