import { useCallback, useEffect, useState } from 'react';
import type { DataNode } from 'antd/es/tree';
import { authApi, systemApi } from '../../api/system';
import type { NavMenuNode } from '../../layout/AdminLayout';
import type { OptionItem } from '../../pages/system/types';
import type { UserInfo } from '../../types';
import { normalizeNavMenus } from '../menu';

interface NamedItem {
  id: number;
  name: string;
}

interface ListResult<T> {
  list: T[];
}

interface DepartmentNode extends NamedItem {
  children?: DepartmentNode[];
}

interface TreeNode extends NamedItem {
  children?: TreeNode[];
}

function toOptionItems(res: ListResult<NamedItem>): OptionItem[] {
  return (res.list || []).map((item) => ({ label: item.name, value: item.id }));
}

function flattenDept(nodes: DepartmentNode[], acc: OptionItem[] = []): OptionItem[] {
  nodes.forEach((node) => {
    acc.push({ label: node.name, value: node.id });
    if (node.children?.length) {
      flattenDept(node.children, acc);
    }
  });
  return acc;
}

function mapTreeData(nodes: TreeNode[]): DataNode[] {
  return nodes.map((node) => ({
    title: node.name,
    key: node.id,
    children: node.children ? mapTreeData(node.children) : undefined,
  }));
}

export function useSystemBootstrap(token: string) {
  const [profile, setProfile] = useState<UserInfo | null>(null);
  const [roles, setRoles] = useState<OptionItem[]>([]);
  const [posts, setPosts] = useState<OptionItem[]>([]);
  const [departments, setDepartments] = useState<OptionItem[]>([]);
  const [dictTypes, setDictTypes] = useState<OptionItem[]>([]);
  const [menuTree, setMenuTree] = useState<DataNode[]>([]);
  const [sideMenus, setSideMenus] = useState<NavMenuNode[]>([]);
  const [permissions, setPermissions] = useState<Array<{ id: number; name: string }>>([]);

  const boot = useCallback(async () => {
    if (!token) {
      return;
    }

    const [profileRes, roleRes, postRes, deptRes, dictRes, menusRes, sideMenusRes, permissionsRes] = await Promise.all([
      authApi.profile(),
      systemApi.roles.list({ page: 1, pageSize: 200 }),
      systemApi.posts.list({ page: 1, pageSize: 200 }),
      systemApi.departments.tree(),
      systemApi.dictTypes.list({ page: 1, pageSize: 200 }),
      systemApi.menus.tree(),
      systemApi.menus.current(),
      systemApi.permissions.list(),
    ]);

    setProfile(profileRes);
    setRoles(toOptionItems(roleRes as ListResult<NamedItem>));
    setPosts(toOptionItems(postRes as ListResult<NamedItem>));
    setDepartments(flattenDept(deptRes as DepartmentNode[]));
    setDictTypes(toOptionItems(dictRes as ListResult<NamedItem>));
    setMenuTree(mapTreeData(menusRes as TreeNode[]));
    setSideMenus(normalizeNavMenus(sideMenusRes));
    setPermissions((permissionsRes as NamedItem[]) || []);
  }, [token]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void boot();
  }, [boot]);

  return {
    profile,
    setProfile,
    roles,
    posts,
    departments,
    dictTypes,
    menuTree,
    sideMenus,
    permissions,
  };
}
