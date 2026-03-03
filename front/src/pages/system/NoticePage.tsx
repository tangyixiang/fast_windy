import { Tag } from 'antd';
import dayjs from 'dayjs';
import ListCrudPage from '../../components/ListCrudPage';
import { systemApi } from '../../api/system';

export default function NoticePage() {
  return (
    <ListCrudPage
      title="通知公告"
      api={systemApi.notices}
      columns={[
        { title: '标题', dataIndex: 'title' },
        { title: '类型', dataIndex: 'type', render: (v: number) => (v === 0 ? '通知' : '公告') },
        { title: '状态', dataIndex: 'status', render: (v: number) => (v === 1 ? <Tag color="success">发布</Tag> : <Tag color="default">草稿</Tag>) },
        { title: '更新时间', dataIndex: 'updatedAt', render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm:ss') },
      ]}
      fields={[
        { name: 'title', label: '标题', required: true },
        { name: 'content', label: '内容', type: 'textarea', required: true },
        { name: 'type', label: '类型', type: 'select', options: [{ label: '通知', value: 0 }, { label: '公告', value: 1 }] },
        { name: 'status', label: '状态', type: 'select', options: [{ label: '草稿', value: 0 }, { label: '发布', value: 1 }] },
      ]}
      initialValues={{ type: 0, status: 0 }}
    />
  );
}
