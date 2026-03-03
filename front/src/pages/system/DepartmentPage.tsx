import { Form, Input } from 'antd';
import TreeCrudPage from '../../components/TreeCrudPage';
import { systemApi } from '../../api/system';

export default function DepartmentPage() {
  return (
    <TreeCrudPage
      title="部门管理"
      api={systemApi.departments}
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
