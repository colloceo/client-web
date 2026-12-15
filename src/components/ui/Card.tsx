import React from 'react';

type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  children: React.ReactNode;
  /** On phones, drop the box: a full-width section with a divider. A card again from `sm` up. */
  flat?: boolean;
};

const BOXED = 'rounded border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-[#131b2e]/90 backdrop-blur-sm shadow-sm';
const FLAT =
  '-mx-2.5 border-b border-slate-200 dark:border-slate-800 sm:mx-0 sm:rounded sm:border sm:border-slate-200/80 sm:dark:border-slate-800 sm:bg-white/90 sm:dark:bg-[#131b2e]/90 sm:backdrop-blur-sm sm:shadow-sm';

export const Card: React.FC<CardProps> = ({ children, className = '', flat = false, ...rest }) => (
  <div className={`${flat ? FLAT : BOXED} ${className}`} {...rest}>
    {children}
  </div>
);
