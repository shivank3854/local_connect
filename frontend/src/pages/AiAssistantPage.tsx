import React from 'react';
import { AiAssistantWidget } from '../components/ai/AiAssistantWidget';

export const AiAssistantPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold text-slate-900">AI Service Matchmaker</h1>
        <p className="mt-1 text-sm text-slate-600">
          Explain your requirement naturally and get matched with verified local professionals from
          our live marketplace database.
        </p>
      </div>
      <AiAssistantWidget />
    </div>
  );
};
