import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AuthLayout, BenefitList, useLogoSrc } from '../../components/layout/AuthLayout';

export const WelcomePage: React.FC = () => {
  const navigate = useNavigate();
  const logoSrc = useLogoSrc();

  return (
    <AuthLayout>
      <div className="flex flex-1 flex-col pt-10 [@media(max-height:700px)]:pt-6 sm:pt-0">
        <div className="flex flex-col items-center gap-3 text-center lg:items-start lg:text-left">
          <img src={logoSrc} alt="Silica" className="mb-1 h-16 w-16 [@media(max-height:700px)]:h-12 [@media(max-height:700px)]:w-12 lg:hidden" />
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white [@media(max-height:700px)]:text-2xl">
            <span className="lg:hidden">Silica</span>
            <span className="hidden lg:inline">Welcome to Silica</span>
          </h1>
          <p className="max-w-[290px] text-[15px] leading-relaxed text-slate-500 dark:text-slate-400 lg:max-w-none">
            <span className="lg:hidden">Fast, reliable courier delivery and freight management at your fingertips.</span>
            <span className="hidden lg:inline">Sign in or create your account to track and manage your deliveries.</span>
          </p>
        </div>

        <BenefitList className="mt-7 [@media(max-height:700px)]:mt-4 [@media(max-height:700px)]:!gap-2 lg:hidden" />

        <div className="mt-auto flex flex-col gap-3.5 pt-8 [@media(max-height:700px)]:pt-5 sm:mt-8 sm:pt-0">
          <button
            onClick={() => navigate('/login')}
            className="flex h-[54px] w-full items-center justify-center gap-2 rounded bg-indigo-600 text-base font-bold text-white transition-colors hover:bg-indigo-500"
          >
            <span>Sign In or Register</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <p className="text-center text-[13px] text-slate-500 dark:text-slate-400 lg:text-left">By signing in you agree to Silica's terms of service.</p>
        </div>
      </div>
    </AuthLayout>
  );
};
