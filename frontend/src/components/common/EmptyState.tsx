import React from 'react';
import { SearchX } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, action }) => (
  <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center flex flex-col items-center">
    <div className="h-12 w-12 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center mb-3">
      <SearchX className="h-6 w-6" />
    </div>
    <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
    <p className="mt-1 text-sm text-slate-600 max-w-md">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);
