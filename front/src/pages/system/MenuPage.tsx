import { Form, Input, Select, Tag } from 'antd';
import * as Icons from '@ant-design/icons';
import TreeCrudPage from '../../components/TreeCrudPage';
import { systemApi } from '../../api/system';

function renderMenuIcon(iconName?: string) {
  if (!iconName) return '-';
  const IconComp = (Icons as Record<string, any>)[iconName];
  if (IconComp) {
    return <IconComp style={{ fontSize: 16 }} />;
  }
  return <Tag>{iconName}</Tag>;
}

export default function MenuPage() {
  return (
    <TreeCrudPage
      title="菜单管理"
      api={systemApi.menus}
      customColumns={(renderActions) => [
        {
          title: '名称',
          dataIndex: 'name',
          key: 'name',
        },
        {
          title: '图标',
          dataIndex: 'icon',
          key: 'icon',
          width: 80,
          align: 'center',
          render: (icon?: string) => renderMenuIcon(icon),
        },
        {
          title: '菜单类型',
          dataIndex: 'type',
          key: 'type',
          width: 100,
          align: 'center',
          render: (type?: number) => {
            if (type === 0) return <Tag color="blue">目录</Tag>;
            if (type === 1) return <Tag color="green">菜单</Tag>;
            if (type === 2) return <Tag color="orange">按钮</Tag>;
            return '-';
          },
        },
        {
          title: '排序',
          dataIndex: 'sort',
          key: 'sort',
          width: 80,
          align: 'center',
        },
        {
          title: '权限标识',
          dataIndex: 'perms',
          key: 'perms',
          render: (perms?: string) => (perms ? <Tag color="geekblue">{perms}</Tag> : '-'),
        },
        {
          title: '组件路径',
          dataIndex: 'component',
          key: 'component',
          render: (comp?: string, record?: Record<string, any>) => comp || record?.path || '-',
        },
        {
          title: '状态',
          dataIndex: 'isHidden',
          key: 'isHidden',
          width: 90,
          align: 'center',
          render: (isHidden?: boolean) =>
            isHidden ? <Tag color="error">隐藏</Tag> : <Tag color="success">显示</Tag>,
        },
        {
          title: '操作',
          key: 'action',
          width: 180,
          align: 'center',
          render: (_, record) => renderActions(record),
        },
      ]}
      extraFields={
        <>
          <Form.Item name="type" label="菜单类型" initialValue={1}>
            <Select options={[{ label: '目录', value: 0 }, { label: '菜单', value: 1 }, { label: '按钮', value: 2 }]} />
          </Form.Item>
          <Form.Item name="icon" label="图标"><Input placeholder="如 SettingOutlined" /></Form.Item>
          <Form.Item name="path" label="路由地址"><Input placeholder="如 /system/users" /></Form.Item>
          <Form.Item name="component" label="组件路径"><Input placeholder="如 users" /></Form.Item>
          <Form.Item name="perms" label="权限标识"><Input placeholder="如 system:user:list" /></Form.Item>
          <Form.Item name="isHidden" label="状态" initialValue={false}>
            <Select options={[{ label: '显示', value: false }, { label: '隐藏', value: true }]} />
          </Form.Item>
        </>
      }
    />
  );
}
