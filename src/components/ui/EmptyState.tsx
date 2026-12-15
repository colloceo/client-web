import React from 'react';

type EmptyStateProps = {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
};

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-4">
    {icon && (
      <div className="mb-3 text-indigo-500 dark:text-indigo-400 [&>svg]:w-8 [&>svg]:h-8" aria-hidden="true">
        {icon}
      </div>
    )}
    <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
    {description && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);
