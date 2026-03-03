import type { Dispatch, SetStateAction } from 'react';
import type { UserInfo } from '../../types';

export interface OptionItem {
  label: string;
  value: number;
}

export interface PageContext {
  roles: OptionItem[];
  posts: OptionItem[];
  departments: OptionItem[];
  dictTypes: OptionItem[];
  openRoleAuth: (record: any) => void;
  setJobLogState: Dispatch<SetStateAction<{ open: boolean; id?: number; logs: any[] }>>;
  profile: UserInfo | null;
}
