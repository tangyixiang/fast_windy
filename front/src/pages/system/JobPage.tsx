import { Button, Space } from 'antd';
import dayjs from 'dayjs';
import ListCrudPage, { statusTag } from '../../components/ListCrudPage';
import { systemApi } from '../../api/system';
import type { PageContext } from './types';

export default function JobPage(ctx: PageContext) {
  return (
    <ListCrudPage
      title="定时任务"
      api={systemApi.jobs}
      columns={[
        { title: '任务名', dataIndex: 'name' },
        { title: '调用目标', dataIndex: 'invokeTarget' },
        { title: 'Cron', dataIndex: 'cronExpression' },
        { title: '状态', dataIndex: 'status', render: statusTag },
        { title: '更新时间', dataIndex: 'updatedAt', render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm:ss') },
      ]}
      fields={[
        { name: 'name', label: '任务名', required: true },
        { name: 'group', label: '任务分组' },
        { name: 'invokeTarget', label: '调用目标', required: true, type: 'select', options: [{ label: 'sessionCleanup', value: 'sessionCleanup' }, { label: 'helloTask', value: 'helloTask' }] },
        { name: 'cronExpression', label: 'Cron表达式', required: true },
        { name: 'status', label: '状态', type: 'select', options: [{ label: '运行', value: 0 }, { label: '暂停', value: 1 }] },
        { name: 'remark', label: '备注', type: 'textarea' },
      ]}
      initialValues={{ group: 'DEFAULT', status: 0 }}
      rowActions={(record, reload) => (
        <Space>
          <Button size="small" onClick={async () => { await systemApi.jobs.run(record.id as number); await reload(); }}>立即执行</Button>
          <Button size="small" onClick={async () => { await systemApi.jobs.status(record.id as number, (record.status as number) === 0 ? 1 : 0); await reload(); }}>{(record.status as number) === 0 ? '暂停' : '启用'}</Button>
          <Button size="small" onClick={async () => { const res = await systemApi.jobs.logs(record.id as number, { page: 1, pageSize: 20 }); ctx.setJobLogState({ open: true, id: record.id as number, logs: (res as any).list || [] }); }}>执行日志</Button>
        </Space>
      )}
    />
  );
}
