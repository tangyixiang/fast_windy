import dayjs from 'dayjs';
import ListCrudPage from '../../components/ListCrudPage';
import { systemApi } from '../../api/system';

export default function OperateLogPage() {
  return (
    <ListCrudPage
      title="操作日志"
      api={{ list: systemApi.logs.operate }}
      editable={false}
      columns={[
        { title: '用户', dataIndex: 'username' },
        { title: '模块', dataIndex: 'module' },
        { title: '方法', dataIndex: 'method', width: 90 },
        { title: '路径', dataIndex: 'path' },
        { title: '状态', dataIndex: 'status', width: 100 },
        { title: '耗时(ms)', dataIndex: 'cost', width: 120 },
        { title: '时间', dataIndex: 'createdAt', width: 180, render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm:ss') },
      ]}
    />
  );
}
