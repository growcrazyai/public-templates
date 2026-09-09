import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Handshake,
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
  Store,
  Tags,
  Sun,
  Trash2,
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
  enquiries: Handshake,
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
  store: Store,
  listings: Tags,
  sun: Sun,
  trash: Trash2,
  x: X,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

export function Icon({ name, ...props }: { name: IconName } & ComponentProps<LucideIcon>) {
  const Glyph = icons[name];
  return <Glyph aria-hidden="true" strokeWidth={1.8} {...props} />;
}
