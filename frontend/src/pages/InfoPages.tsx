import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail, MapPin, Phone, Send, ShieldCheck } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export const HowItWorksPage: React.FC = () => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
    <h1 className="text-3xl font-extrabold text-slate-900">How Local Connect Works</h1>
    <p className="mt-2 text-slate-600">
      Simple, transparent local service booking for Bhopal and growing Indian cities.
    </p>
    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
      {[
        { title: '1. Search or Ask AI', desc: 'Browse verified categories or describe your problem in natural language to our AI assistant.' },
        { title: '2. Compare Local Pros', desc: 'View transparent INR pricing, locality coverage, ratings, and genuine customer feedback.' },
        { title: '3. Book Your Time Slot', desc: 'Pick a date, non-conflicting time slot, and saved address in seconds.' },
        { title: '4. Pay & Rate Safely', desc: 'Track status updates, pay via UPI/cards with verified signatures, and leave an honest review.' },
      ].map((step) => (
        <div key={step.title} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-soft">
          <h2 className="text-lg font-bold text-brand-800">{step.title}</h2>
          <p className="mt-2 text-sm text-slate-600">{step.desc}</p>
        </div>
      ))}
    </div>
    <div className="mt-10">
      <Link to="/services" className="px-6 py-3 rounded-xl bg-teal-600 text-white font-bold text-sm">
        Explore Services Now
      </Link>
    </div>
  </div>
);

export const ContactPage: React.FC = () => {
  const { showToast } = useToast();
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <h1 className="text-3xl font-extrabold text-slate-900">Help & Contact</h1>
      <p className="mt-2 text-sm text-slate-600">
        Need help with a booking, payment, or provider verification? Reach out to our Bhopal support desk.
      </p>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-soft">
          <div className="flex items-center gap-3 text-sm text-slate-700">
            <MapPin className="h-5 w-5 text-teal-600" />
            <span>Local Connect Hub, MP Nagar Zone II, Bhopal, MP 462011</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-700">
            <Phone className="h-5 w-5 text-teal-600" />
            <span>+91 755 400 1234 (Mon–Sat, 9 AM – 8 PM IST)</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-700">
            <Mail className="h-5 w-5 text-teal-600" />
            <span>support@localconnect.in</span>
          </div>
          <div className="p-4 rounded-xl bg-brand-50 text-xs text-brand-800 flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
            <span>All verified bookings are backed by Local Connect dispute & refund support.</span>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
            showToast('Your support request has been logged. We will email you shortly.', 'success');
          }}
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-soft"
        >
          {submitted ? (
            <div className="py-8 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
              <p className="mt-3 font-bold text-slate-900">Message Received</p>
              <p className="text-xs text-slate-500 mt-1">Our support team responds within 24 hours.</p>
            </div>
          ) : (
            <>
              <input type="text" required placeholder="Your Name" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              <input type="email" required placeholder="Email Address" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              <textarea rows={4} required placeholder="How can we help?" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-brand-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <Send className="h-4 w-4" /> Send Message
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
};

export const PolicyPage: React.FC<{ title: string; sections: Array<{ heading: string; body: string }> }> = ({
  title,
  sections,
}) => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
    <h1 className="text-3xl font-extrabold text-slate-900">{title}</h1>
    <div className="mt-6 bg-white rounded-3xl border border-slate-200 p-8 space-y-6 shadow-soft">
      {sections.map((sec) => (
        <div key={sec.heading}>
          <h2 className="text-lg font-bold text-slate-900">{sec.heading}</h2>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{sec.body}</p>
        </div>
      ))}
    </div>
  </div>
);
