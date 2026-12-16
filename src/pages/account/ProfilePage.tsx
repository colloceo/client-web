import React from 'react';
import { Building2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Card } from '../../components/ui/Card';
import { BusinessUpgradeForm, ProfileForm } from './ProfileForms';

export const ProfilePage: React.FC = () => {
  const { isVendorAccount } = useAuth();

  return (
    <div className="sm:space-y-6">
      <Card flat className="px-4 py-5 sm:p-6">
        <ProfileForm />
      </Card>

      {!isVendorAccount && (
        <Card flat className="px-4 py-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-base">
            <Building2 className="w-5 h-5 text-indigo-500" />
            <span>Upgrade to Business Account</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Convert your personal profile into a business account to invite team members and manage shared orders.
          </p>
          <BusinessUpgradeForm />
        </Card>
      )}
    </div>
  );
};
