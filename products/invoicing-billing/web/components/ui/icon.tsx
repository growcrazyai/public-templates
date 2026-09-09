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
  PanelLeftClose,
  PanelLeftOpen,
  Printer,
  Palette,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  ReceiptText,
  Save,
  Search,
  Settings,
  Sun,
  Trash2,
  UsersRound,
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
  file: FileText,
  menu: Menu,
  monitor: Monitor,
  moon: Moon,
  notes: Notebook,
  palette: Palette,
  panelClose: PanelLeftClose,
  panelOpen: PanelLeftOpen,
  print: Printer,
  pencil: Pencil,
  pin: Pin,
  plus: Plus,
  refresh: RefreshCw,
  invoice: ReceiptText,
  save: Save,
  search: Search,
  settings: Settings,
  sun: Sun,
  trash: Trash2,
  clients: UsersRound,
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
