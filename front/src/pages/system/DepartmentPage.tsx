import { Form, Input } from 'antd';
import TreeCrudPage from '../../components/TreeCrudPage';
import { systemApi } from '../../api/system';

export default function DepartmentPage() {
  return (
    <TreeCrudPage
      title="部门管理"
      api={systemApi.departments}
      customColumns={(renderActions) => [
        {
          title: '部门名称',
          dataIndex: 'name',
          key: 'name',
        },
        {
          title: '负责人',
          dataIndex: 'leader',
          key: 'leader',
          render: (val?: string) => val || '-',
        },
        {
          title: '电话',
          dataIndex: 'phone',
          key: 'phone',
          render: (val?: string) => val || '-',
        },
        {
          title: '邮箱',
          dataIndex: 'email',
          key: 'email',
          render: (val?: string) => val || '-',
        },
        {
          title: '排序',
          dataIndex: 'sort',
          key: 'sort',
          width: 80,
          align: 'center',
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
          <Form.Item name="leader" label="负责人"><Input /></Form.Item>
          <Form.Item name="phone" label="电话"><Input /></Form.Item>
          <Form.Item name="email" label="邮箱"><Input /></Form.Item>
        </>
      }
    />
  );
}
