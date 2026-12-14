import React from 'react';

type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  children: React.ReactNode;
};

export const Card: React.FC<CardProps> = ({ children, className = '', ...rest }) => (
  <div
    className={`rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-[#131b2e]/90 backdrop-blur-sm shadow-sm ${className}`}
    {...rest}
  >
    {children}
  </div>
);
