import ListCrudPage, { statusTag } from '../../components/ListCrudPage';
import { systemApi } from '../../api/system';

export default function DictTypePage() {
  return (
    <ListCrudPage
      title="字典类型"
      api={systemApi.dictTypes}
      columns={[
        { title: '名称', dataIndex: 'name' },
        { title: '类型编码', dataIndex: 'type' },
        { title: '状态', dataIndex: 'status', render: statusTag },
        { title: '备注', dataIndex: 'remark' },
      ]}
      fields={[
        { name: 'name', label: '字典名称', required: true },
        { name: 'type', label: '字典类型', required: true },
        { name: 'status', label: '状态', type: 'select', options: [{ label: '正常', value: 0 }, { label: '停用', value: 1 }] },
        { name: 'remark', label: '备注', type: 'textarea' },
      ]}
      initialValues={{ status: 0 }}
    />
  );
}
