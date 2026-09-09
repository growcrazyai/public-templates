import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Menu,
  Monitor,
  Moon,
  Notebook,
  Eye,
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
  Users,
  Wifi,
  WifiOff,
  X,
  type LucideIcon,
} from "lucide-react";
import type { ComponentProps } from "react";

const icons = {
  alert: AlertTriangle,
  back: ArrowLeft,
  check: CheckCircle2,
  chevron: ChevronRight,
  dashboard: LayoutDashboard,
  eye: Eye,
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
  users: Users,
  wifi: Wifi,
  wifiOff: WifiOff,
  x: X,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

export function Icon({ name, ...props }: { name: IconName } & ComponentProps<LucideIcon>) {
  const Glyph = icons[name];
  return <Glyph aria-hidden="true" strokeWidth={1.8} {...props} />;
}
