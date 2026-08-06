import { Modal, Tree, Typography } from 'antd';
import type { DataNode } from 'antd/es/tree';
import { systemApi } from '../../api/system';
import type { RoleAuthState } from '../types';

const { Title } = Typography;

interface Props {
  state: RoleAuthState;
  menuTree: DataNode[];
  permissions?: Array<{ id: number; name: string }>;
  onChange: (next: RoleAuthState) => void;
  onSuccess: () => void;
}

export default function RoleAuthModal({ state, menuTree, onChange, onSuccess }: Props) {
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
          permissionIds: state.permissionIds || [],
        });
        onSuccess();
        onChange({ ...state, open: false });
      }}
      width={520}
    >
      <div style={{ padding: '10px 0', maxHeight: '480px', overflowY: 'auto' }}>
        <Title level={5} style={{ marginBottom: 12 }}>菜单与按钮权限</Title>
        <Tree
          checkable
          checkedKeys={state.menuIds}
          treeData={menuTree}
          defaultExpandAll
          onCheck={(keys) => {
            const values = Array.isArray(keys) ? keys : keys.checked;
            onChange({ ...state, menuIds: values.map((value) => Number(value)) });
          }}
        />
      </div>
    </Modal>
  );
}
