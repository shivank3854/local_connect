import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Loader2, Send, Sparkles, Star, MapPin, ArrowRight } from 'lucide-react';
import { getAiSuggestionsApi, ProviderItem } from '../../services/marketplace';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorMessage } from '../../services/api';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  analysis?: {
    categoryName: string | null;
    city: string | null;
    locality: string | null;
    extractedRequirements: Record<string, string>;
  };
  recommendations?: Array<{
    provider: ProviderItem;
    whyRecommended: string;
  }>;
}

const SUGGESTED_PROMPTS = [
  'My bathroom tap is leaking, and I need someone nearby.',
  'I need a mathematics tutor for class 10 in Bhopal.',
  'Split AC is not cooling properly in Arera Colony.',
  'Looking for full home deep cleaning before a family event.',
];

export const AiAssistantWidget: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { selectedCity } = useLanguage();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Namaste! Describe what you need help with in ${selectedCity} or nearby, and I'll match you with verified Local Connect professionals.`,
    },
  ]);

  const sendQuery = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await getAiSuggestionsApi({
        query: trimmed,
        city: selectedCity,
      });

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: res.message,
        analysis: res.analysis,
        recommendations: res.recommendations,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: extractErrorMessage(err, 'Unable to fetch recommendations right now.'),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-card overflow-hidden flex flex-col">
      <div className="px-6 py-4 bg-gradient-to-r from-brand-800 via-brand-700 to-teal-700 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-white/15 flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-teal-200" />
          </div>
          <div>
            <h3 className="font-bold text-base">Local Connect AI Service Assistant</h3>
            <p className="text-xs text-blue-100">
              Instant provider matching from live verified listings
            </p>
          </div>
        </div>
      </div>

      {/* Chat History */}
      <div
        className={`p-5 space-y-4 overflow-y-auto bg-slate-50/70 ${
          compact ? 'max-h-[360px]' : 'min-h-[380px] max-h-[520px]'
        }`}
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[90%] sm:max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                msg.role === 'user'
                  ? 'bg-brand-700 text-white rounded-br-sm'
                  : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-sm'
              }`}
            >
              {msg.role === 'assistant' && (
                <div className="flex items-center gap-1.5 text-xs font-bold text-teal-700 mb-1">
                  <Bot className="h-3.5 w-3.5" /> Local Connect AI
                </div>
              )}
              <p>{msg.text}</p>

              {msg.analysis && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {msg.analysis.categoryName && (
                    <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-800 text-[11px] font-semibold border border-brand-100">
                      Category: {msg.analysis.categoryName}
                    </span>
                  )}
                  {msg.analysis.city && (
                    <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 text-[11px] font-semibold border border-teal-100">
                      City: {msg.analysis.city}
                    </span>
                  )}
                  {Object.entries(msg.analysis.extractedRequirements || {}).map(([k, v]) => (
                    <span
                      key={k}
                      className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium capitalize"
                    >
                      {k}: {v}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Recommendation Cards */}
            {msg.recommendations && msg.recommendations.length > 0 && (
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
                {msg.recommendations.map(({ provider, whyRecommended }) => (
                  <div
                    key={provider._id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm hover:border-teal-400 transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold text-slate-900 text-sm">
                          {provider.userId?.fullName || provider.profession}
                        </h4>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400" />
                          {provider.averageRating > 0 ? provider.averageRating.toFixed(1) : 'New'}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-brand-700">{provider.profession}</p>
                      <p className="mt-2 text-xs text-slate-600 leading-relaxed">{whyRecommended}</p>
                      <div className="mt-2 flex items-center gap-1 text-[11px] text-slate-500">
                        <MapPin className="h-3 w-3 text-teal-600" />
                        <span>
                          {provider.city} ({provider.serviceAreas.slice(0, 2).join(', ')})
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-sm font-extrabold text-slate-900">
                        ₹{provider.basePrice}
                        <span className="text-[11px] font-normal text-slate-500">
                          {' '}
                          {provider.pricingUnit}
                        </span>
                      </span>
                      <Link
                        to={`/providers/${provider._id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
                      >
                        View & Book <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 bg-white border border-slate-200 rounded-2xl px-4 py-2.5 w-fit">
            <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
            Analyzing your problem and finding verified local pros...
          </div>
        )}
      </div>

      {/* Suggested prompts */}
      <div className="px-5 py-3 bg-white border-t border-slate-100 flex flex-wrap gap-1.5">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => void sendQuery(prompt)}
            className="text-xs px-3 py-1.5 rounded-full bg-slate-100 hover:bg-teal-50 hover:text-teal-800 text-slate-700 transition font-medium"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendQuery(input);
        }}
        className="p-4 bg-white border-t border-slate-200 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Describe your issue (e.g. My bathroom tap is leaking in MP Nagar)..."
          className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-semibold text-sm inline-flex items-center gap-1.5 disabled:opacity-50 transition"
        >
          <Send className="h-4 w-4" />
          Ask AI
        </button>
      </form>
    </div>
  );
};
