import {
  LayoutGrid,
  ClipboardList,
  Package,
  Activity,
  LucideIcon,
} from 'lucide-react';

interface profileType {
  avatar: LucideIcon;
  title: string;
  href: string;
  badge: boolean;
}

const profileDD: profileType[] = [
  {
    avatar: LayoutGrid,
    title: 'Live Kitchen Board',
    href: '/live-board',
    badge: false,
  },
  {
    avatar: ClipboardList,
    title: 'Orders History',
    href: '/orders',
    badge: false,
  },
  {
    avatar: Package,
    title: 'Menu & Stock',
    href: '/menu-inventory',
    badge: false,
  },
  {
    avatar: Activity,
    title: 'System Event Feed',
    href: '/event-feed',
    badge: false,
  },
];

export { profileDD };
