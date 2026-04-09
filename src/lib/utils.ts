import { format } from 'date-fns';

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'dd/MMM/yyyy');
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'dd/MMM/yyyy HH:mm');
}

export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

export const STATUS_COLORS: Record<string, string> = {
  RECEIVED: 'bg-blue-100 text-blue-800 border-blue-200',
  UNDER_REVIEW: 'bg-amber-100 text-amber-800 border-amber-200',
  PENDING_DOCS: 'bg-red-100 text-red-800 border-red-200',
  QUERY_RAISED: 'bg-orange-100 text-orange-800 border-orange-200',
  IN_PROCESS: 'bg-violet-100 text-violet-800 border-violet-200',
  COMPLETED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-red-100 text-red-700 border-red-200',
  CLOSED: 'bg-gray-100 text-gray-700 border-gray-200',
};

export function getStatusBadgeClass(statusCode: string): string {
  return STATUS_COLORS[statusCode] || 'bg-gray-100 text-gray-800 border-gray-200';
}
