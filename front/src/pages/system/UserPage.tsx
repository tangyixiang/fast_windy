import { Button, Space } from 'antd';
import dayjs from 'dayjs';
import ListCrudPage, { statusTag } from '../../components/ListCrudPage';
import { systemApi } from '../../api/system';
import type { PageContext } from './types';

export default function UserPage(ctx: PageContext) {
  return (
    <ListCrudPage
      title="用户管理"
      api={systemApi.users}
      searchPlaceholder="用户名/昵称/手机号"
      enableSelection
      filters={[
        { name: 'deptId', label: '按部门筛选', type: 'select', options: ctx.departments },
        { name: 'status', label: '状态筛选', type: 'select', options: [{ label: '正常', value: 0 }, { label: '停用', value: 1 }] },
      ]}
      topActions={(rows, reload, clear) => (
        <Button
          disabled={!rows.length}
          onClick={async () => {
            await systemApi.users.resetPasswordBatch(rows.map((item: any) => Number(item.id)), '123456');
            clear();
            await reload();
          }}
        >
          批量重置密码
        </Button>
      )}
      columns={[
        { title: '账号', dataIndex: 'username' },
        { title: '昵称', dataIndex: 'nickname' },
        { title: '角色', dataIndex: ['role', 'name'] },
        { title: '部门', dataIndex: ['dept', 'name'] },
        { title: '头像', dataIndex: 'avatar', render: (v: string) => (v ? <a href={v} target="_blank" rel="noreferrer">{v}</a> : '-') },
        { title: '状态', dataIndex: 'status', render: statusTag },
        { title: '创建时间', dataIndex: 'createdAt', render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm:ss') },
      ]}
      fields={[
        { name: 'username', label: '账号', required: true },
        { name: 'password', label: '密码', required: true },
        { name: 'nickname', label: '昵称', required: true },
        { name: 'roleId', label: '角色', type: 'select', options: ctx.roles, required: true },
        { name: 'deptId', label: '部门', type: 'select', options: ctx.departments },
        { name: 'postIds', label: '岗位ID(逗号分隔)', type: 'text' },
        { name: 'status', label: '状态', type: 'select', options: [{ label: '正常', value: 0 }, { label: '停用', value: 1 }] },
      ]}
      initialValues={{ status: 0 }}
      rowActions={(record, reload) => (
        <Space>
          <Button size="small" onClick={async () => { await systemApi.users.status(record.id as number, (record.status as number) === 0 ? 1 : 0); await reload(); }}>{(record.status as number) === 0 ? '停用' : '启用'}</Button>
          <Button size="small" onClick={async () => { await systemApi.users.resetPassword(record.id as number, '123456'); await reload(); }}>重置密码</Button>
          <Button
            size="small"
            onClick={async () => {
              const filename = window.prompt('输入头像文件名(如 avatar.png)');
              const contentBase64 = window.prompt('粘贴 base64 内容(data:image/png;base64,...或纯base64)');
              if (!filename || !contentBase64) {
                return;
              }
              const upload = await systemApi.users.uploadAvatar(filename, contentBase64);
              await systemApi.users.update(record.id as number, { avatar: (upload as any).url });
              await reload();
            }}
          >
            上传头像
          </Button>
        </Space>
      )}
    />
  );
}
