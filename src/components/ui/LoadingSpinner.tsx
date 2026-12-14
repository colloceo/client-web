import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingSpinner: React.FC<{ label?: string; className?: string }> = ({ label, className = '' }) => (
  <div className={`flex flex-col items-center justify-center py-12 gap-3 text-slate-500 dark:text-slate-400 ${className}`}>
    <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
    {label && <span className="text-sm">{label}</span>}
  </div>
);
