import { useEffect, useMemo, useState } from 'react';
import {
  App,
  Button,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { Key } from 'react';

export type FieldType = 'text' | 'textarea' | 'number' | 'select' | 'switch';

export interface FieldSchema {
  name: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  options?: Array<{ label: string; value: string | number }>;
  multiple?: boolean;
  span?: number;
  hideInEdit?: boolean;
  hideInCreate?: boolean;
}

interface ListResponse<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

interface PageApi<Id extends string | number = string | number> {
  list: (params: Record<string, unknown>) => Promise<unknown>;
  create?: (payload: Record<string, unknown>) => Promise<unknown>;
  update?: (id: Id, payload: Record<string, unknown>) => Promise<unknown>;
  remove?: (id: Id) => Promise<unknown>;
}

interface ListCrudPageProps<T extends Record<string, unknown>, Id extends string | number = string | number> {
  title: string;
  columns: ColumnsType<T>;
  api: PageApi<Id>;
  fields?: FieldSchema[];
  searchPlaceholder?: string;
  initialValues?: Record<string, unknown>;
  editable?: boolean;
  rowActions?: (record: T, reload: () => Promise<void>) => React.ReactNode;
  removeKey?: string;
  rowKey?: string;
  filters?: Array<{
    name: string;
    label: string;
    type: 'select' | 'input';
    options?: Array<{ label: string; value: string | number }>;
  }>;
  initialFilters?: Record<string, string | number | undefined>;
  enableSelection?: boolean;
  deleteText?: string;
  topActions?: (
    selectedRows: T[],
    reload: () => Promise<void>,
    clearSelection: () => void,
  ) => React.ReactNode;
}

const renderByType = (field: FieldSchema) => {
  switch (field.type) {
    case 'number':
      return <InputNumber style={{ width: '100%' }} />;
    case 'switch':
      return <Switch checkedChildren="启用" unCheckedChildren="停用" />;
    case 'select':
      return <Select options={field.options || []} mode={field.multiple ? 'multiple' : undefined} allowClear />;
    case 'textarea':
      return <Input.TextArea rows={4} />;
    default:
      return <Input />;
  }
};

export default function ListCrudPage<T extends Record<string, unknown>, Id extends string | number = string | number>(
  props: ListCrudPageProps<T, Id>,
) {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [editing, setEditing] = useState<T | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [list, setList] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [filterValues, setFilterValues] = useState<Record<string, string | number | undefined>>(props.initialFilters || {});
  const [selectedRowKeys, setSelectedRowKeys] = useState<Key[]>([]);
  const [form] = Form.useForm();
  const rowKeyName = props.rowKey || 'id';
  const removeKeyName = props.removeKey || 'id';
  const getRecordKey = (record: T) => record[rowKeyName as keyof T] as Key;
  const getUpdateId = (record: T) => record.id as Id;
  const getRemoveId = (record: T) => record[removeKeyName as keyof T] as Id;

  const editable = props.editable ?? Boolean(props.api.create || props.api.update);
  const normalizeListResponse = (raw: any): ListResponse<T> => {
    // 兼容两种返回：1) 直接 { list,total,page,pageSize } 2) AxiosResponse 包裹
    const payload = raw?.data ?? raw;
    return {
      list: (payload?.list || []) as T[],
      total: Number(payload?.total || 0),
      page: Number(payload?.page || page),
      pageSize: Number(payload?.pageSize || pageSize),
    };
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const raw = await props.api.list({ page, pageSize, keyword, ...filterValues });
      const res = normalizeListResponse(raw);
      setList(res.list || []);
      setTotal(res.total || 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, JSON.stringify(filterValues)]);

  useEffect(() => {
    if (!props.initialFilters) {
      return;
    }
    setPage(1);
    setFilterValues(props.initialFilters);
  }, [JSON.stringify(props.initialFilters)]);

  const onSearch = () => {
    setPage(1);
    void loadData();
  };

  const selectedRows = list.filter((item) => selectedRowKeys.includes(getRecordKey(item)));

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    if (props.initialValues) {
      form.setFieldsValue(props.initialValues);
    }
    setOpen(true);
  };

  const openEdit = (record: T) => {
    setEditing(record);
    // Avoid sharing mutable references (e.g. array fields) with table row data.
    const nextValues =
      typeof structuredClone === 'function'
        ? structuredClone(record as Record<string, unknown>)
        : JSON.parse(JSON.stringify(record));
    form.setFieldsValue(nextValues);
    setOpen(true);
  };

  const closeModal = () => {
    setOpen(false);
    setEditing(null);
    form.resetFields();
  };

  const submit = async () => {
    const values = await form.validateFields();
    if (editing && props.api.update) {
      await props.api.update(getUpdateId(editing), values);
      message.success('更新成功');
    } else if (props.api.create) {
      await props.api.create(values);
      message.success('新增成功');
    }
    closeModal();
    await loadData();
  };

  const actionColumns = useMemo<ColumnsType<T>>(() => {
    const hasRowAction = editable || Boolean(props.rowActions) || Boolean(props.api.remove);
    if (!hasRowAction) {
      return [];
    }
    const baseActions: ColumnsType<T> = [
      {
        title: '操作',
        key: 'action',
        width: 260,
        render: (_, record) => (
          <Space className="action-buttons">
            {editable && props.api.update && <Button size="small" onClick={() => openEdit(record)}>编辑</Button>}
            {props.rowActions ? props.rowActions(record, loadData) : null}
            {props.api.remove && (
              <Popconfirm
                title={`确认${props.deleteText || '删除'}?`}
                onConfirm={async () => {
                  await props.api.remove?.(getRemoveId(record));
                  message.success(`${props.deleteText || '删除'}成功`);
                  await loadData();
                }}
              >
                <Button type="primary" danger size="small">
                  {props.deleteText || '删除'}
                </Button>
              </Popconfirm>
            )}
          </Space>
        ),
      },
    ];
    return baseActions;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editable, props.api.remove, props.api.update, props.rowActions]);

  return (
    <div className="module-panel">
      <div className="module-header">
        <div>
          <h3>{props.title}</h3>
        </div>
        <Space>
          <Input
            placeholder={props.searchPlaceholder || '关键字搜索'}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            allowClear
            style={{ width: 240 }}
            onPressEnter={onSearch}
          />
          {(props.filters || []).map((filter) =>
            filter.type === 'select' ? (
              <Select
                key={filter.name}
                allowClear
                placeholder={filter.label}
                style={{ width: 180 }}
                options={filter.options || []}
                value={filterValues[filter.name]}
                onChange={(value) => setFilterValues((prev) => ({ ...prev, [filter.name]: value }))}
              />
            ) : (
              <Input
                key={filter.name}
                allowClear
                placeholder={filter.label}
                style={{ width: 180 }}
                value={filterValues[filter.name] as string}
                onChange={(e) => setFilterValues((prev) => ({ ...prev, [filter.name]: e.target.value }))}
              />
            ),
          )}
          <Button onClick={onSearch}>查询</Button>
          {props.topActions ? props.topActions(selectedRows, loadData, () => setSelectedRowKeys([])) : null}
          {editable && props.api.create && (
            <Button type="primary" onClick={openCreate}>
              新增
            </Button>
          )}
        </Space>
      </div>

      <Table<T>
        rowKey={props.rowKey || 'id'}
        loading={loading}
        columns={[...props.columns, ...actionColumns]}
        dataSource={list}
        rowSelection={
          props.enableSelection
            ? {
                selectedRowKeys,
                onChange: (keys) => setSelectedRowKeys(keys),
              }
            : undefined
        }
        pagination={{
          total,
          current: page,
          pageSize,
          onChange: (nextPage, nextPageSize) => {
            setPage(nextPage);
            setPageSize(nextPageSize);
          },
        }}
      />

      <Modal
        title={editing ? `编辑${props.title}` : `新增${props.title}`}
        open={open}
        onCancel={closeModal}
        onOk={() => void submit()}
        okText="确认"
        cancelText="取消"
        styles={{ body: { paddingTop: 20 } }}
        destroyOnClose
        width={760}
      >
        <Form
          form={form}
          layout="horizontal"
          labelCol={{ flex: '96px' }}
          wrapperCol={{ flex: 'auto' }}
          labelAlign="right"
          initialValues={props.initialValues}
        >
          <div className="form-grid">
            {(props.fields || [])
              .filter((field) => {
                if (editing && field.hideInEdit) return false;
                if (!editing && field.hideInCreate) return false;
                return true;
              })
              .map((field) => {
                const isRemarkTextarea =
                  field.type === 'textarea' &&
                  (field.name.toLowerCase() === 'remark' || field.label.includes('备注'));
                const isWide = field.span === 2 || isRemarkTextarea;
                return (
                  <Form.Item
                    className={isWide ? 'field-wide' : ''}
                    key={field.name}
                    name={field.name}
                    label={field.label}
                    valuePropName={field.type === 'switch' ? 'checked' : 'value'}
                    rules={[{ required: field.required, message: `请输入${field.label}` }]}
                  >
                    {renderByType(field)}
                  </Form.Item>
                );
              })}
          </div>
        </Form>
      </Modal>
    </div>
  );
}

export const statusTag = (value: number) =>
  value === 0 ? <Tag color="success">正常</Tag> : <Tag color="error">停用</Tag>;
