import { Modal, Table, Tag } from 'antd';
import dayjs from 'dayjs';
import type { JobLogState } from '../types';

interface Props {
  state: JobLogState;
  onChange: (next: JobLogState) => void;
}

export default function JobLogModal({ state, onChange }: Props) {
  return (
    <Modal
      title="任务执行日志"
      open={state.open}
      onCancel={() => onChange({ open: false, logs: [] })}
      footer={null}
      width={900}
    >
      <Table
        rowKey="id"
        dataSource={state.logs}
        pagination={false}
        columns={[
          { title: '状态', dataIndex: 'status', render: (v: number) => (v === 0 ? <Tag color="success">成功</Tag> : <Tag color="error">失败</Tag>) },
          { title: '消息', dataIndex: 'response', ellipsis: true },
          { title: '耗时(ms)', dataIndex: 'cost', width: 120 },
          { title: '执行时间', dataIndex: 'createdAt', width: 180, render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm:ss') },
        ]}
      />
    </Modal>
  );
}
