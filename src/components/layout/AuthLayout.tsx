import React from "react";
import { MapPin, MessageSquare, Moon, Receipt, Sun } from "lucide-react";
import { useAppearance } from "../../contexts/AppearanceContext";
import { APP_VERSION_LABEL } from "../../utils/appVersion";
import { RouteArt } from "../ui/RouteArt";

export const BENEFITS = [
  {
    icon: MapPin,
    title: "Real-Time Fleet Tracking",
    desc: "Follow your shipments live on the map with accurate GPS coordinates and countdown ETAs.",
  },
  {
    icon: MessageSquare,
    title: "Direct Courier Messaging",
    desc: "Chat directly with assigned delivery drivers and dispatchers throughout transit.",
  },
  {
    icon: Receipt,
    title: "Invoices & Waybills",
    desc: "Access instant proof of delivery, downloadable manifest PDFs, and hassle-free payments.",
  },
];

export const BenefitList: React.FC<{ className?: string }> = ({
  className = "",
}) => (
  <ul className={`flex flex-col gap-2.5 ${className}`}>
    {BENEFITS.map(({ icon: Icon, title, desc }) => (
      <li
        key={title}
        className="flex items-start gap-3 rounded border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-[#131b2e]/90 p-3.5 [@media(max-height:700px)]:p-3 lg:border-0 lg:bg-transparent lg:dark:bg-transparent lg:p-0"
      >
        <Icon
          className="mt-0.5 h-5 w-5 shrink-0 text-indigo-500"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900 dark:text-white lg:text-base">
            {title}
          </p>
          <p className="mt-0.5 text-xs leading-4 text-slate-500 dark:text-slate-400 lg:text-sm lg:leading-5">
            {desc}
          </p>
        </div>
      </li>
    ))}
  </ul>
);

export function useLogoSrc() {
  const { isDark } = useAppearance();
  return isDark ? "/brand/silica-mark.svg" : "/brand/silica-mark-light.svg";
}

/**
 * Frame for the signed-out screens.
 * Phone: full screen. Tablet: a centred card. Desktop: brand panel on the left, form on the right.
 */
export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { isDark, toggleTheme } = useAppearance();
  const logoSrc = useLogoSrc();

  return (
    <div className="fixed inset-0 overflow-y-auto overscroll-none bg-slate-50 dark:bg-[#0b101b]">
      <div className="relative flex min-h-full flex-col lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <aside className="relative hidden overflow-hidden border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2e] lg:flex lg:flex-col lg:justify-between lg:gap-10 lg:p-12 xl:p-16">
          <div className="relative flex items-center gap-3">
            <img src={logoSrc} alt="" className="h-10 w-10" />
            <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Silica
            </span>
          </div>
          <div className="relative max-w-md">
            <RouteArt className="mb-8 w-full max-w-sm [@media(max-height:860px)]:hidden" />
            <h2 className="text-4xl font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white">
              Your deliveries, at your fingertips.
            </h2>
            <p className="mt-4 text-base text-slate-500 dark:text-slate-400">
              Fast, reliable courier delivery and freight management, from
              booking to proof of delivery.
            </p>
            <BenefitList className="mt-8 !gap-5" />
          </div>
          <p className="relative text-xs text-slate-400 dark:text-slate-500 tabular-nums">
            Silica {APP_VERSION_LABEL}
          </p>
        </aside>

        <main className="flex flex-1 flex-col px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-[calc(1rem+env(safe-area-inset-top))] sm:justify-center sm:px-8 sm:py-10">
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="absolute right-4 top-[calc(1rem+env(safe-area-inset-top))] z-10 rounded border border-slate-200 bg-white p-2.5 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            {isDark ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </button>
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col *:my-auto sm:flex-none sm:rounded sm:border sm:border-slate-200/80 sm:dark:border-slate-800 sm:bg-white/90 sm:dark:bg-[#131b2e]/90 sm:p-8 sm:shadow-sm lg:border-0 lg:dark:border-0 lg:bg-transparent lg:dark:bg-transparent lg:p-0 lg:shadow-none">
            {children}
          </div>
          <p className="mt-4 text-center text-[11px] text-slate-400 dark:text-slate-500 tabular-nums lg:hidden">
            Silica {APP_VERSION_LABEL}
          </p>
        </main>
      </div>
    </div>
  );
};
