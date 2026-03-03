import ListCrudPage, { statusTag } from '../../components/ListCrudPage';
import { systemApi } from '../../api/system';

export default function PostPage() {
  return (
    <ListCrudPage
      title="岗位管理"
      api={systemApi.posts}
      columns={[
        { title: '编码', dataIndex: 'code' },
        { title: '名称', dataIndex: 'name' },
        { title: '排序', dataIndex: 'sort' },
        { title: '状态', dataIndex: 'status', render: statusTag },
      ]}
      fields={[
        { name: 'code', label: '岗位编码', required: true },
        { name: 'name', label: '岗位名称', required: true },
        { name: 'sort', label: '排序', type: 'number' },
        { name: 'status', label: '状态', type: 'select', options: [{ label: '正常', value: 0 }, { label: '停用', value: 1 }] },
      ]}
      initialValues={{ status: 0, sort: 0 }}
    />
  );
}
