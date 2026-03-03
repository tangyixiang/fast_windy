import { Card, Statistic, Typography } from 'antd';
import { DeploymentUnitOutlined, SettingOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';
import type { PageContext } from '../system/types';

const { Title } = Typography;

export default function DashboardPage({ profile, roles, posts, departments }: PageContext) {
  return (
    <div>
      <Title level={3} style={{ marginTop: 0 }}>系统工作台</Title>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <Card><Statistic title="当前用户" value={profile?.username || '-'} prefix={<UserOutlined />} /></Card>
        <Card><Statistic title="角色数量" value={roles.length} prefix={<SettingOutlined />} /></Card>
        <Card><Statistic title="岗位数量" value={posts.length} prefix={<TeamOutlined />} /></Card>
        <Card><Statistic title="部门数量" value={departments.length} prefix={<DeploymentUnitOutlined />} /></Card>
      </div>
    </div>
  );
}
