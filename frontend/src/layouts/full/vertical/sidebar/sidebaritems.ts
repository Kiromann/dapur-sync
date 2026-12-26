import { uniqueId } from 'lodash';
import {
  LayoutGrid,
  ClipboardList,
  Package,
  Activity,
  LucideIcon,
} from 'lucide-react';

export interface ChildItem {
  id?: number | string;
  name: string;
  icon?: LucideIcon;
  items?: ChildItem[];
  item?: unknown;
  url?: string;
  color?: string;
  disabled?: boolean;
  subtitle?: string;
  badge?: boolean;
  badgeType?: string;
  badgeContent?: string;
  isActive?: boolean;
  external?: boolean;
  isPro?: boolean;
}

export interface MenuItem {
  heading?: string;
  name?: string;
  icon?: LucideIcon;
  id?: number | string;
  to?: string;
  item?: MenuItem[];
  items?: ChildItem[];
  url?: string;
  disabled?: boolean;
  subtitle?: string;
  badgeType?: string;
  badge?: boolean;
  badgeContent?: string;
  isActive?: boolean;
  isPro?: boolean;
}

const SidebarContent: MenuItem[] = [
  {
    heading: 'KITCHEN OPERATIONS',
    items: [
      {
        id: uniqueId(),
        name: 'Live Board',
        icon: LayoutGrid,
        url: '/live-board',
      },
      {
        id: uniqueId(),
        name: 'Orders',
        icon: ClipboardList,
        url: '/orders',
      },
    ],
  },
  {
    heading: 'INVENTORY & SYSTEMS',
    items: [
      {
        id: uniqueId(),
        name: 'Menu & Stock',
        icon: Package,
        url: '/menu-inventory',
      },
      {
        id: uniqueId(),
        name: 'Event Feed',
        icon: Activity,
        url: '/event-feed',
      },
    ],
  },
];

export default SidebarContent;
