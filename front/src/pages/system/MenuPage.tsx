import { Form, Input, Select } from 'antd';
import TreeCrudPage from '../../components/TreeCrudPage';
import { systemApi } from '../../api/system';

export default function MenuPage() {
  return (
    <TreeCrudPage
      title="菜单管理"
      api={systemApi.menus}
      extraFields={
        <>
          <Form.Item name="path" label="路由地址"><Input /></Form.Item>
          <Form.Item name="component" label="组件路径"><Input /></Form.Item>
          <Form.Item name="perms" label="权限标识"><Input /></Form.Item>
          <Form.Item name="icon" label="图标"><Input /></Form.Item>
          <Form.Item name="type" label="类型" initialValue={1}>
            <Select options={[{ label: '目录', value: 0 }, { label: '菜单', value: 1 }, { label: '按钮', value: 2 }]} />
          </Form.Item>
        </>
      }
    />
  );
}
