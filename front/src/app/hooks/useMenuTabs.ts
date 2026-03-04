import { useEffect, useMemo, useState } from 'react';
import type { Location, NavigateFunction } from 'react-router-dom';
import type { NavMenuNode } from '../../layout/AdminLayout';
import {
  DEFAULT_MENU_KEY,
  getMenuKeyByPath,
  getPathByMenuKey,
  type MenuKey,
} from '../../router/menuRoute';
import {
  buildMenuTitleMap,
  canAccessPageKey,
  getFirstPageKey,
  getTabLabel,
  normalizeTabKey,
} from '../menu';

interface UseMenuTabsParams {
  token: string;
  sideMenus: NavMenuNode[];
  location: Location;
  navigate: NavigateFunction;
}

export function useMenuTabs({ token, sideMenus, location, navigate }: UseMenuTabsParams) {
  const [openTabKeys, setOpenTabKeys] = useState<MenuKey[]>([DEFAULT_MENU_KEY]);
  const activeKey = getMenuKeyByPath(location.pathname) || DEFAULT_MENU_KEY;
  const activeTabKey = normalizeTabKey(activeKey);

  const menuTitleMap = useMemo(() => buildMenuTitleMap(sideMenus), [sideMenus]);
  const tabs = useMemo(
    () =>
      openTabKeys.map((key) => ({
        key,
        label: getTabLabel(key, menuTitleMap),
        closable: key !== DEFAULT_MENU_KEY,
      })),
    [menuTitleMap, openTabKeys],
  );

  useEffect(() => {
    if (!token || !activeTabKey) {
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpenTabKeys((prev) => {
      const normalized = prev.map((key) => normalizeTabKey(key));
      const deduped = Array.from(new Set(normalized));
      if (deduped.includes(activeTabKey)) {
        return deduped;
      }
      return [...deduped, activeTabKey];
    });
  }, [token, activeTabKey]);

  useEffect(() => {
    if (!token) {
      return;
    }
    if (getMenuKeyByPath(location.pathname)) {
      return;
    }
    navigate(getPathByMenuKey(DEFAULT_MENU_KEY), { replace: true });
  }, [token, location.pathname, navigate]);

  useEffect(() => {
    if (!token || sideMenus.length === 0 || activeKey === DEFAULT_MENU_KEY) {
      return;
    }
    if (canAccessPageKey(sideMenus, activeKey)) {
      return;
    }
    const fallback = getFirstPageKey(sideMenus) || DEFAULT_MENU_KEY;
    navigate(getPathByMenuKey(fallback), { replace: true });
  }, [token, sideMenus, activeKey, navigate]);

  const handleChangeMenu = (key: MenuKey) => {
    navigate(getPathByMenuKey(key));
  };

  const handleCloseTab = (key: MenuKey) => {
    if (key === DEFAULT_MENU_KEY) {
      return;
    }

    setOpenTabKeys((prev) => {
      const closeIndex = prev.indexOf(key);
      if (closeIndex === -1) {
        return prev;
      }

      const next = prev.filter((item) => item !== key);
      if (activeTabKey === key) {
        const fallback = next[closeIndex - 1] || next[closeIndex] || DEFAULT_MENU_KEY;
        navigate(getPathByMenuKey(fallback));
      }
      return next;
    });
  };

  const resetTabs = () => setOpenTabKeys([DEFAULT_MENU_KEY]);

  return {
    activeKey,
    activeTabKey,
    tabs,
    handleChangeMenu,
    handleCloseTab,
    resetTabs,
  };
}
