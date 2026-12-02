import {
  BookOpen,
  Bookmark,
  BookMarked,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  Images,
  Landmark,
  LayoutDashboard,
  Library,
  Megaphone,
  PiggyBank,
  School,
  ScrollText,
  Sparkles,
  Bell,
  BookUser,
  UserRound,
  UserPlus,
  UserCog,
  Users,
  Wallet,
  Presentation,
  Receipt,
  Rows3,
  Tags,
  ListOrdered,
  FileSpreadsheet,
  FileDown,
  SlidersHorizontal,
  Settings,
  Shield,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type NavItem = {
  href?: string;
  label: string;
  icon: LucideIcon;
  children?: NavItem[];
};

export type NavGroup = {
  title: string;
  items: NavItem[];
};

export const navGroups: NavGroup[] = [
  {
    title: "Home",
    items: [
      { href: "/overview", label: "Overview", icon: LayoutDashboard },
      {
        label: "Person",
        icon: Users,
        children: [
          { href: "/parents", label: "Parent", icon: UserRound },
          { href: "/students", label: "Student", icon: GraduationCap },
          { href: "/teachers", label: "Teacher", icon: Presentation },
          { href: "/directors", label: "Director", icon: UserCog },
        ],
      },
      {
        label: "Accounting",
        icon: Landmark,
        children: [
          { href: "/accounting/receipts", label: "Receipt", icon: Receipt },
          { href: "/accounting/installments", label: "Installments", icon: ListOrdered },
          { href: "/accounting/payments", label: "Payment", icon: Wallet },
          { href: "/accounting/records", label: "Record", icon: BookMarked },
          { href: "/accounting/invoices", label: "Invoice", icon: FileSpreadsheet },
          {
            href: "/accounting/statement",
            label: "Statement of Account",
            icon: ScrollText,
          },
          { href: "/accounting/items", label: "Items", icon: Tags },
          {
            href: "/accounting/registration-packages",
            label: "Registration Packages",
            icon: ClipboardList,
          },
          { href: "/accounting/accounts", label: "Accounts", icon: PiggyBank },
        ],
      },
      { href: "/registrations", label: "Registration", icon: UserPlus },
    ],
  },
  {
    title: "Academics",
    items: [
      { href: "/class-courses", label: "Classes & Courses", icon: Bookmark },
      { href: "/teaches", label: "Teach", icon: BookUser },
      { href: "/teacher-supervisors", label: "Supervisors", icon: Shield },
      { href: "/section-titles", label: "Section titles", icon: Tags },
      { href: "/sections", label: "Sections", icon: Rows3 },
      { href: "/schedule", label: "Weekly schedule", icon: CalendarDays },
      {
        label: "Grades",
        icon: GraduationCap,
        children: [
          {
            href: "/grades/by-course",
            label: "Grade by course",
            icon: BookMarked,
          },
          {
            href: "/grades/by-type",
            label: "Grade by type",
            icon: ListOrdered,
          },
          {
            href: "/grade-forms",
            label: "Grade form",
            icon: FileSpreadsheet,
          },
          {
            href: "/grade-card-settings",
            label: "Grade card settings",
            icon: SlidersHorizontal,
          },
          {
            href: "/export-grade-card",
            label: "Export grade card",
            icon: FileDown,
          },
        ],
      },
      { href: "/exams", label: "Exam schedules", icon: BookOpen },
      { href: "/courses", label: "Courses", icon: Library },
      { href: "/classes", label: "Classes", icon: School },
    ],
  },
  {
    title: "Operations",
    items: [
      {
        label: "Attendance",
        icon: ClipboardList,
        children: [
          { href: "/attendance", label: "Attendance", icon: ClipboardList },
          { href: "/attendance/reasons", label: "Reason", icon: Tags },
        ],
      },
      { href: "/agenda", label: "Agenda", icon: ScrollText },
      {
        label: "Notices",
        icon: Bell,
        children: [
          { href: "/notices", label: "Notices", icon: Bell },
          { href: "/notices/types", label: "Notice type", icon: Tags },
        ],
      },
    ],
  },
  {
    title: "School",
    items: [
      { href: "/announcements", label: "Announcements", icon: Megaphone },
      { href: "/teacher-tasks", label: "Teacher tasks", icon: ClipboardList },
      { href: "/activities", label: "Activities", icon: Sparkles },
      { href: "/albums", label: "Albums", icon: Images },
      { href: "/school", label: "School details", icon: School },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];
