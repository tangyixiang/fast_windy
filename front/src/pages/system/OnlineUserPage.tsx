import { Tag } from 'antd';
import dayjs from 'dayjs';
import ListCrudPage from '../../components/ListCrudPage';
import { systemApi } from '../../api/system';

export default function OnlineUserPage() {
  return (
    <ListCrudPage
      title="在线用户"
      api={{ list: systemApi.onlineUsers.list, remove: systemApi.onlineUsers.remove }}
      editable={false}
      rowKey="token"
      removeKey="token"
      columns={[
        { title: '账号', dataIndex: 'username' },
        { title: 'IP', dataIndex: 'ip' },
        { title: 'User-Agent', dataIndex: 'userAgent', ellipsis: true },
        { title: '登录时间', dataIndex: 'loginAt', render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm:ss') },
        { title: '活跃时间', dataIndex: 'lastActiveAt', render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm:ss') },
      ]}
      rowActions={() => <Tag color="orange">在线</Tag>}
    />
  );
}
