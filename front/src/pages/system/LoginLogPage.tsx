import { Tag } from 'antd';
import dayjs from 'dayjs';
import ListCrudPage from '../../components/ListCrudPage';
import { systemApi } from '../../api/system';

export default function LoginLogPage() {
  return (
    <ListCrudPage
      title="登录日志"
      api={{ list: systemApi.logs.login }}
      editable={false}
      columns={[
        { title: '账号', dataIndex: 'username' },
        { title: 'IP', dataIndex: 'ip' },
        { title: '浏览器', dataIndex: 'browser', ellipsis: true },
        { title: '状态', dataIndex: 'status', render: (v: number) => (v === 0 ? <Tag color="success">成功</Tag> : <Tag color="error">失败</Tag>) },
        { title: '信息', dataIndex: 'msg' },
        { title: '时间', dataIndex: 'loginTime', render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm:ss') },
      ]}
    />
  );
}
