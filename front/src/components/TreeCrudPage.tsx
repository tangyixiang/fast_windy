import { useEffect, useState } from 'react';
import { App, Button, Form, Input, InputNumber, Modal, Popconfirm, Space, Table, TreeSelect } from 'antd';
import type { ColumnsType } from 'antd/es/table';

interface TreeNode<Id extends string | number = number> {
  id: Id;
  parentId?: Id | null;
  name: string;
  [key: string]: unknown;
  children?: TreeNode<Id>[];
}

interface TreeCrudApi<Id extends string | number = number> {
  tree: () => Promise<unknown>;
  create: (payload: Record<string, unknown>) => Promise<unknown>;
  update: (id: Id, payload: Record<string, unknown>) => Promise<unknown>;
  remove: (id: Id) => Promise<unknown>;
}

interface TreeCrudPageProps<Id extends string | number = number> {
  title: string;
  api: TreeCrudApi<Id>;
  extraFields?: React.ReactNode;
  customColumns?: (
    renderActions: (record: TreeNode<Id>) => React.ReactNode
  ) => ColumnsType<TreeNode<Id>>;
}

interface TreeSelectNode {
  title: string;
  value: string | number;
  key: string | number;
  children?: TreeSelectNode[];
}

const mapTree = <Id extends string | number>(list: TreeNode<Id>[]): TreeSelectNode[] =>
  list.map((item) => ({
    title: item.name,
    value: item.id,
    key: item.id,
    children: item.children ? mapTree(item.children) : undefined,
  }));

export default function TreeCrudPage<Id extends string | number = number>({
  title,
  api,
  extraFields,
  customColumns,
}: TreeCrudPageProps<Id>) {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<TreeNode<Id>[]>([]);
  const [editing, setEditing] = useState<TreeNode<Id> | null>(null);
  const [form] = Form.useForm();

  const loadData = async () => {
    setLoading(true);
    try {
      const raw = await api.tree();
      const payload = (raw as { data?: unknown })?.data ?? raw;
      setList((Array.isArray(payload) ? payload : []) as TreeNode<Id>[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const closeModal = () => {
    setOpen(false);
    setEditing(null);
    form.resetFields();
  };

  const submit = async () => {
    const values = await form.validateFields();
    if (editing) {
      await api.update(editing.id, values);
      message.success('更新成功');
    } else {
      await api.create(values);
      message.success('新增成功');
    }
    closeModal();
    await loadData();
  };

  const renderDefaultActions = (record: TreeNode<Id>) => (
    <Space className="action-buttons">
      <Button
        size="small"
        onClick={() => {
          setEditing(record);
          const nextValues =
            typeof structuredClone === 'function'
              ? structuredClone(record)
              : JSON.parse(JSON.stringify(record));
          form.setFieldsValue(nextValues);
          setOpen(true);
        }}
      >
        编辑
      </Button>
      <Popconfirm
        title="确认删除?"
        onConfirm={async () => {
          await api.remove(record.id);
          message.success('删除成功');
          await loadData();
        }}
      >
        <Button type="primary" danger size="small">
          删除
        </Button>
      </Popconfirm>
    </Space>
  );

  const defaultColumns: ColumnsType<TreeNode<Id>> = [
    { title: '名称', dataIndex: 'name', key: 'name' },
    { title: '排序', dataIndex: 'sort', key: 'sort', width: 120 },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_, record) => renderDefaultActions(record),
    },
  ];

  const columns = customColumns ? customColumns(renderDefaultActions) : defaultColumns;

  return (
    <div className="module-panel">
      <div className="module-header">
        <h3>{title}</h3>
        <Button
          type="primary"
          onClick={() => {
            setEditing(null);
            form.resetFields();
            setOpen(true);
          }}
        >
          新增
        </Button>
      </div>

      <Table<TreeNode<Id>>
        rowKey="id"
        loading={loading}
        dataSource={list}
        pagination={false}
        columns={columns}
      />

      <Modal
        title={editing ? `编辑${title}` : `新增${title}`}
        open={open}
        onCancel={closeModal}
        onOk={() => void submit()}
        okText="确认"
        cancelText="取消"
        styles={{ body: { paddingTop: 20 } }}
        destroyOnClose
      >
        <Form
          form={form}
          layout="horizontal"
          labelCol={{ flex: '96px' }}
          wrapperCol={{ flex: 'auto' }}
          labelAlign="right"
        >
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="parentId" label="上级">
            <TreeSelect
              allowClear
              treeData={mapTree(list)}
              placeholder="请选择上级"
            />
          </Form.Item>
          <Form.Item name="sort" label="排序" initialValue={0}>
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>
          {extraFields}
        </Form>
      </Modal>
    </div>
  );
}
