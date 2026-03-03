import ListCrudPage from '../../components/ListCrudPage';
import { systemApi } from '../../api/system';

export default function ConfigPage() {
  return (
    <ListCrudPage
      title="参数管理"
      api={systemApi.configs}
      columns={[
        { title: '参数名', dataIndex: 'name' },
        { title: '参数键', dataIndex: 'key' },
        { title: '参数值', dataIndex: 'value' },
        { title: '类型', dataIndex: 'type', render: (v: number) => (v === 0 ? '系统' : '自定义') },
      ]}
      fields={[
        { name: 'name', label: '参数名', required: true },
        { name: 'key', label: '参数键', required: true },
        { name: 'value', label: '参数值', required: true },
        { name: 'type', label: '类型', type: 'select', options: [{ label: '系统参数', value: 0 }, { label: '自定义参数', value: 1 }] },
        { name: 'remark', label: '备注', type: 'textarea' },
      ]}
      initialValues={{ type: 0 }}
    />
  );
}
