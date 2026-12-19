import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <BrandLogo size="md" inverted />
            <p className="mt-4 text-sm text-slate-400 leading-relaxed">
              Connecting households and businesses in Bhopal and tier-2/tier-3 Indian cities with
              verified, skilled local professionals at transparent prices.
            </p>
            <div className="mt-4 space-y-1.5 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-teal-400" />
                <span>MP Nagar Zone II, Bhopal, Madhya Pradesh</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-teal-400" />
                <span>support@localconnect.in</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-teal-400" />
                <span>+91 755 400 1234</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Marketplace
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/services" className="hover:text-teal-300 transition">
                  Browse All Services
                </Link>
              </li>
              <li>
                <Link to="/services/electrician" className="hover:text-teal-300 transition">
                  Electricians in Bhopal
                </Link>
              </li>
              <li>
                <Link to="/services/plumber" className="hover:text-teal-300 transition">
                  Plumbers Near You
                </Link>
              </li>
              <li>
                <Link to="/ai-assistant" className="hover:text-teal-300 transition">
                  AI Service Assistant
                </Link>
              </li>
              <li>
                <Link to="/become-provider" className="hover:text-teal-300 transition">
                  Become a Provider
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Company
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/about" className="hover:text-teal-300 transition">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-teal-300 transition">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-teal-300 transition">
                  Contact & Help
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Legal & Policies
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/privacy-policy" className="hover:text-teal-300 transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-teal-300 transition">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link to="/refund-policy" className="hover:text-teal-300 transition">
                  Refund Policy
                </Link>
              </li>
            </ul>
            <div className="mt-5 flex items-center gap-3 text-xs">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                Instagram
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                LinkedIn
              </a>
              <a
                href="https://x.com"
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                X
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <p>© {new Date().getFullYear()} Local Connect Technologies. All rights reserved.</p>
          <p>Made for India • Currency: INR (₹)</p>
        </div>
      </div>
    </footer>
  );
};
