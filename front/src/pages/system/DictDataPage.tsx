import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import ListCrudPage, { statusTag } from '../../components/ListCrudPage';
import { systemApi } from '../../api/system';
import type { PageContext } from './types';

export default function DictDataPage(ctx: PageContext) {
  const location = useLocation();
  const dictTypeIdFromUrl = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const raw = params.get('dictTypeId');
    if (!raw) {
      return undefined;
    }
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  }, [location.search]);

  return (
    <ListCrudPage
      title="字典数据"
      api={systemApi.dictData}
      initialFilters={{ dictTypeId: dictTypeIdFromUrl }}
      filters={[
        { name: 'dictTypeId', label: '按字典类型筛选', type: 'select', options: ctx.dictTypes },
      ]}
      columns={[
        { title: '字典类型', dataIndex: ['dict_type', 'name'] },
        { title: '标签', dataIndex: 'label' },
        { title: '值', dataIndex: 'value' },
        { title: '排序', dataIndex: 'sort' },
        { title: '状态', dataIndex: 'status', render: statusTag },
      ]}
      fields={[
        { name: 'dictTypeId', label: '字典类型', type: 'select', options: ctx.dictTypes, required: true },
        { name: 'label', label: '标签', required: true },
        { name: 'value', label: '值', required: true },
        { name: 'sort', label: '排序', type: 'number' },
        { name: 'listClass', label: '样式类名' },
        { name: 'status', label: '状态', type: 'select', options: [{ label: '正常', value: 0 }, { label: '停用', value: 1 }] },
      ]}
      initialValues={{ status: 0, sort: 0, ...(dictTypeIdFromUrl ? { dictTypeId: dictTypeIdFromUrl } : {}) }}
    />
  );
}
