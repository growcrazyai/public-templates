import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Copy,
  FileText,
  LayoutDashboard,
  KeyRound,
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
  RotateCw,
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
  chart: BarChart3,
  check: CheckCircle2,
  chevron: ChevronRight,
  copy: Copy,
  dashboard: LayoutDashboard,
  file: FileText,
  docs: BookOpen,
  key: KeyRound,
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
  rotate: RotateCw,
  save: Save,
  search: Search,
  settings: Settings,
  sun: Sun,
  trash: Trash2,
  x: X,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

export function Icon({
  name,
  ...props
}: { name: IconName } & ComponentProps<LucideIcon>) {
  const Glyph = icons[name];
  return <Glyph aria-hidden="true" strokeWidth={1.8} {...props} />;
}
