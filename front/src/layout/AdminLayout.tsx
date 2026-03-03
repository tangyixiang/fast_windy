import {
  BellOutlined,
  DatabaseOutlined,
  DeploymentUnitOutlined,
  FileTextOutlined,
  LaptopOutlined,
  LogoutOutlined,
  MonitorOutlined,
  NotificationOutlined,
  ScheduleOutlined,
  SettingOutlined,
  TeamOutlined,
  ToolOutlined,
  UnorderedListOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Button, Layout, Menu, Space, Tabs, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import type { ItemType, MenuItemType } from 'antd/es/menu/interface';
import type { MenuKey } from '../router/menuRoute';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

export interface NavMenuNode {
  id: number;
  name: string;
  icon?: string | null;
  path?: string | null;
  component?: string | null;
  pageKey?: MenuKey | null;
  type?: number;
  children?: NavMenuNode[];
}

const iconMap: Record<string, React.ReactNode> = {
  LaptopOutlined: <LaptopOutlined />,
  UserOutlined: <UserOutlined />,
  DeploymentUnitOutlined: <DeploymentUnitOutlined />,
  TeamOutlined: <TeamOutlined />,
  UnorderedListOutlined: <UnorderedListOutlined />,
  SettingOutlined: <SettingOutlined />,
  DatabaseOutlined: <DatabaseOutlined />,
  FileTextOutlined: <FileTextOutlined />,
  NotificationOutlined: <NotificationOutlined />,
  ScheduleOutlined: <ScheduleOutlined />,
  MonitorOutlined: <MonitorOutlined />,
  ToolOutlined: <ToolOutlined />,
};

const staticDashboardMenu: NavMenuNode = {
  id: -1,
  name: '工作台',
  icon: 'LaptopOutlined',
  pageKey: 'dashboard',
};

function resolveIcon(icon?: string | null) {
  if (!icon) {
    return <UnorderedListOutlined />;
  }
  return iconMap[icon] ?? <UnorderedListOutlined />;
}

interface BuildResult {
  items: ItemType[];
  keyPathMap: Record<string, string[]>;
}

function buildMenuItems(nodes: NavMenuNode[], parentKeys: string[] = []): BuildResult {
  const keyPathMap: Record<string, string[]> = {};

  const items = nodes.map((node) => {
    const pageKey = node.pageKey?.trim();
    const children = node.children || [];
    const hasChildren = children.length > 0;
    const key = pageKey || `menu-${node.id}`;

    keyPathMap[key] = parentKeys;

    if (hasChildren) {
      const childResult = buildMenuItems(children, [...parentKeys, key]);
      Object.assign(keyPathMap, childResult.keyPathMap);
      return {
        key,
        icon: resolveIcon(node.icon),
        label: node.name,
        children: childResult.items,
      } as MenuItemType;
    }

    return {
      key,
      icon: resolveIcon(node.icon),
      label: node.name,
      disabled: !pageKey,
    } as MenuItemType;
  });

  return { items, keyPathMap };
}

interface Props {
  activeKey: MenuKey;
  username?: string;
  menus?: NavMenuNode[];
  tabs: Array<{ key: MenuKey; label: string; closable?: boolean }>;
  onChangeMenu: (key: MenuKey) => void;
  onChangeTab: (key: MenuKey) => void;
  onCloseTab: (key: MenuKey) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function AdminLayout({
  activeKey,
  username,
  menus = [],
  tabs,
  onChangeMenu,
  onChangeTab,
  onCloseTab,
  onLogout,
  children,
}: Props) {
  const { items, activeParentKeys } = useMemo(() => {
    const hasDashboard = menus.some((item) => item.pageKey === 'dashboard');
    const mergedMenus = hasDashboard ? menus : [staticDashboardMenu, ...menus];
    const result = buildMenuItems(mergedMenus);
    return {
      items: result.items,
      activeParentKeys: result.keyPathMap[activeKey] || [],
    };
  }, [menus, activeKey]);

  const [openKeys, setOpenKeys] = useState<string[]>(activeParentKeys);

  useEffect(() => {
    setOpenKeys((prev) => Array.from(new Set([...prev, ...activeParentKeys])));
  }, [activeParentKeys]);

  return (
    <Layout className="shell-layout">
      <Sider width={240} className="shell-sider">
        <div className="brand">FAST WINDY</div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[activeKey]}
          openKeys={openKeys}
          items={items}
          onOpenChange={(keys) => setOpenKeys(keys as string[])}
          onClick={({ key }) => onChangeMenu(key as MenuKey)}
        />
      </Sider>
      <Layout>
        <Header className="shell-header">
          <Space size={16}>
            <BellOutlined className="header-icon" />
            <Text>{username}</Text>
            <Button type="text" icon={<LogoutOutlined />} onClick={onLogout}>
              退出
            </Button>
          </Space>
        </Header>
        <div className="shell-tabs">
          <Tabs
            hideAdd
            type="editable-card"
            activeKey={activeKey}
            items={tabs}
            onChange={(key) => onChangeTab(key as MenuKey)}
            onEdit={(targetKey, action) => {
              if (action === 'remove' && targetKey) {
                onCloseTab(targetKey as MenuKey);
              }
            }}
          />
        </div>
        <Content className="shell-content">{children}</Content>
      </Layout>
    </Layout>
  );
}
