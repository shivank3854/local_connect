import React from 'react';

export const SkeletonCard: React.FC = () => (
  <div className="bg-white rounded-2xl border border-slate-200 p-5 animate-pulse">
    <div className="flex items-center gap-4">
      <div className="h-14 w-14 rounded-full bg-slate-200" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-2/3 bg-slate-200 rounded" />
        <div className="h-3 w-1/2 bg-slate-200 rounded" />
      </div>
    </div>
    <div className="mt-4 space-y-2">
      <div className="h-3 w-full bg-slate-200 rounded" />
      <div className="h-3 w-5/6 bg-slate-200 rounded" />
    </div>
    <div className="mt-5 flex justify-between items-center">
      <div className="h-5 w-20 bg-slate-200 rounded" />
      <div className="h-9 w-24 bg-slate-200 rounded-xl" />
    </div>
  </div>
);
