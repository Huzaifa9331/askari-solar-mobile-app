import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/Button';
import { evaluateAdminGuardAccess } from '../lib/storeLogic';

interface AdminGuardProps {
  children: React.ReactNode;
  onUnauthorized: () => void;
}

export const AdminGuard: React.FC<AdminGuardProps> = ({ children, onUnauthorized }) => {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-8 h-8 rounded-full border-2 border-[#10B981] border-t-transparent animate-spin" />
      </div>
    );
  }

  const access = evaluateAdminGuardAccess(profile);
  if (!access.allowed) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-[#F4F8F5]">
        <div className="w-16 h-16 rounded-2xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center mb-4">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-[#12221B]">Access Denied</h2>
        <p className="text-xs text-[#6B7C74] mt-1.5 max-w-[260px] leading-relaxed">
          Ye account admin nahi hai. Only authorized Askari Solar staff can access this section.
        </p>
        <div className="mt-5 w-full max-w-[220px]">
          <Button fullWidth onClick={onUnauthorized}>
            Return to Store
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
