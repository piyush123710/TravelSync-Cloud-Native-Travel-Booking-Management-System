import {
  CheckCircle2,
  Clock,
  PlaneTakeoff,
  XCircle,
  CheckCheck,
} from 'lucide-react';
import type { BookingStatus, LegStatus } from '../types/travel.ts';

interface StatusLabelProps {
  status: BookingStatus | LegStatus;
}

export function StatusLabel({ status }: StatusLabelProps) {
  switch (status) {
    case 'Confirmed':
    case 'Scheduled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          {status}
        </span>
      );
    case 'Checked In':
    case 'Boarding':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 whitespace-nowrap">
          <PlaneTakeoff className="w-3.5 h-3.5 shrink-0" />
          {status}
        </span>
      );
    case 'Pending':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          {status}
        </span>
      );
    case 'Completed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
          <CheckCheck className="w-3.5 h-3.5 shrink-0" />
          {status}
        </span>
      );
    case 'Cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          {status}
        </span>
      );
  }
}
