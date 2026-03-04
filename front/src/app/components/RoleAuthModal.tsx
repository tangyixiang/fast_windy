import { Modal, Select, Tree, Typography } from 'antd';
import type { DataNode } from 'antd/es/tree';
import { systemApi } from '../../api/system';
import type { RoleAuthState } from '../types';

const { Title } = Typography;

interface Props {
  state: RoleAuthState;
  menuTree: DataNode[];
  permissions: Array<{ id: number; name: string }>;
  onChange: (next: RoleAuthState) => void;
  onSuccess: () => void;
}

export default function RoleAuthModal({ state, menuTree, permissions, onChange, onSuccess }: Props) {
  return (
    <Modal
      title={`角色授权 - ${state.roleName || ''}`}
      open={state.open}
      onCancel={() => onChange({ ...state, open: false })}
      onOk={async () => {
        if (!state.roleId) {
          return;
        }
        await systemApi.roles.assignMenus(state.roleId, {
          menuIds: state.menuIds,
          permissionIds: state.permissionIds,
        });
        onSuccess();
        onChange({ ...state, open: false });
      }}
      width={920}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div>
          <Title level={5}>菜单权限</Title>
          <Tree
            checkable
            checkedKeys={state.menuIds}
            treeData={menuTree}
            onCheck={(keys) => {
              const values = Array.isArray(keys) ? keys : keys.checked;
              onChange({ ...state, menuIds: values.map((value) => Number(value)) });
            }}
          />
        </div>
        <div>
          <Title level={5}>按钮权限</Title>
          <Select
            mode="multiple"
            style={{ width: '100%' }}
            value={state.permissionIds}
            onChange={(value) => onChange({ ...state, permissionIds: value as number[] })}
            options={permissions.map((item) => ({ label: item.name, value: item.id }))}
          />
        </div>
      </div>
    </Modal>
  );
}
