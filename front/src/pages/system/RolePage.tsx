import { Button } from 'antd';
import ListCrudPage, { statusTag } from '../../components/ListCrudPage';
import { systemApi } from '../../api/system';
import type { PageContext } from './types';

export default function RolePage(ctx: PageContext) {
  return (
    <ListCrudPage
      title="角色管理"
      api={systemApi.roles}
      columns={[
        { title: '角色名', dataIndex: 'name' },
        { title: '角色编码', dataIndex: 'code' },
        { title: '数据范围', dataIndex: 'dataScope', render: (v: number) => ['全部数据', '本部门及以下', '本部门', '仅本人', '自定义'][v - 1] || '-' },
        { title: '状态', dataIndex: 'status', render: statusTag },
      ]}
      fields={[
        { name: 'name', label: '角色名称', required: true },
        { name: 'code', label: '角色编码', required: true },
        { name: 'sort', label: '排序', type: 'number' },
        { name: 'dataScope', label: '数据范围', type: 'select', options: [{ label: '全部数据', value: 1 }, { label: '本部门及以下', value: 2 }, { label: '本部门', value: 3 }, { label: '仅本人', value: 4 }, { label: '自定义', value: 5 }] },
        { name: 'status', label: '状态', type: 'select', options: [{ label: '正常', value: 0 }, { label: '停用', value: 1 }] },
      ]}
      initialValues={{ status: 0, sort: 0, dataScope: 1 }}
      rowActions={(record) => <Button size="small" onClick={() => ctx.openRoleAuth(record)}>授权</Button>}
    />
  );
}
