import { AlertCircle, CheckCircle2, Loader2, WifiOff } from 'lucide-react';
import type { SyncStatus as SyncStatusType } from '@/hooks/use-board-sync';

interface SyncStatusProps {
  status: SyncStatusType;
}

const config: Record<
  SyncStatusType,
  { icon: React.ReactNode; label: string; className: string }
> = {
  loading: {
    icon: <Loader2 className="h-3.5 w-3.5 animate-spin" />,
    label: 'Memuat...',
    className: 'border-slate-200 bg-slate-50 text-slate-500',
  },
  online: {
    icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
    label: 'Tersimpan',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-600',
  },
  offline: {
    icon: <WifiOff className="h-3.5 w-3.5 text-red-500" />,
    label: 'Offline',
    className: 'border-red-200 bg-red-50 text-red-600',
  },
  error: {
    icon: <AlertCircle className="h-3.5 w-3.5 text-amber-500" />,
    label: 'Error sync',
    className: 'border-amber-200 bg-amber-50 text-amber-600',
  },
};

export function SyncStatus({ status }: SyncStatusProps) {
  const { icon, label, className } = config[status];

  return (
    <div
      className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${className}`}
    >
      {icon}
      {label}
    </div>
  );
}
