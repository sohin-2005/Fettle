import {
  BarChart3,
  HeartPulse,
  History,
  LayoutDashboard,
  PersonStanding,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  shortcut: string;
  section: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, shortcut: "G D", section: "Train" },
  { href: "/body-map", label: "Body Map", icon: PersonStanding, shortcut: "G B", section: "Train" },
  { href: "/history", label: "History", icon: History, shortcut: "G H", section: "Review" },
  { href: "/analytics", label: "Analytics", icon: BarChart3, shortcut: "G A", section: "Review" },
  { href: "/health", label: "Health", icon: HeartPulse, shortcut: "G Y", section: "You" },
  { href: "/settings", label: "Settings", icon: Settings, shortcut: "G S", section: "You" },
];

export const NAV_SECTIONS = ["Train", "Review", "You"];

export const PAGE_TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/body-map": "Body Map",
  "/history": "Training History",
  "/analytics": "Analytics",
  "/health": "Health & Recovery",
  "/settings": "Settings",
};
