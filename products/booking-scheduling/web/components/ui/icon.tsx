import {
  AlertTriangle,
  ArrowLeft,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileText,
  LayoutDashboard,
  Menu,
  Monitor,
  Moon,
  Notebook,
  PanelLeftClose,
  PanelLeftOpen,
  Palette,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  Sun,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import type { ComponentProps } from "react";

const icons = {
  alert: AlertTriangle,
  back: ArrowLeft,
  booking: CalendarCheck2,
  calendar: CalendarDays,
  check: CheckCircle2,
  chevron: ChevronRight,
  clock: Clock3,
  dashboard: LayoutDashboard,
  file: FileText,
  menu: Menu,
  monitor: Monitor,
  moon: Moon,
  notes: Notebook,
  palette: Palette,
  panelClose: PanelLeftClose,
  panelOpen: PanelLeftOpen,
  pencil: Pencil,
  pin: Pin,
  plus: Plus,
  refresh: RefreshCw,
  save: Save,
  search: Search,
  settings: Settings,
  sun: Sun,
  trash: Trash2,
  x: X,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

export function Icon({ name, ...props }: { name: IconName } & ComponentProps<LucideIcon>) {
  const Glyph = icons[name];
  return <Glyph aria-hidden="true" strokeWidth={1.8} {...props} />;
}
