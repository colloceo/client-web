import React from 'react';
import { getColorFromStatus } from '../../utils/format';

type BadgeProps = {
  label: string;
  color?: 'green' | 'indigo' | 'amber' | 'red' | 'slate';
  status?: string | null;
  className?: string;
};

const COLOR_MAP = {
  green: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  indigo: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/25',
  amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25',
  red: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25',
  slate: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/25',
};

export const Badge: React.FC<BadgeProps> = ({ label, color, status, className = '' }) => {
  const resolved = color ?? (status ? getColorFromStatus(status) : 'slate');
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap shrink-0 px-2.5 py-0.5 rounded-full text-xs font-medium border ${COLOR_MAP[resolved]} ${className}`}
    >
      {label}
    </span>
  );
};
