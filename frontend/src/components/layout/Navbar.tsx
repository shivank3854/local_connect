import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  ChevronDown,
  Globe,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { SUPPORTED_CITIES, useLanguage } from '../../context/LanguageContext';
import { getNotificationsApi, markAllNotificationsReadApi, markNotificationReadApi } from '../../services/marketplace';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { language, toggleLanguage, t, selectedCity, setSelectedCity } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const { data: notifData } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: getNotificationsApi,
    enabled: Boolean(user),
    refetchInterval: 30000,
  });

  const unreadCount = notifData?.unreadCount || 0;
  const notifications = notifData?.notifications || [];

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'provider'
      ? '/provider/dashboard'
      : '/dashboard';

  const handleLogout = async () => {
    setProfileOpen(false);
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-brand-700 font-semibold' : 'text-slate-600 hover:text-brand-700'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="shrink-0">
              <BrandLogo size="sm" />
            </Link>

            <nav className="hidden lg:flex items-center gap-5">
              <NavLink to="/" className={navLinkClass}>
                {t('home')}
              </NavLink>
              <NavLink to="/services" className={navLinkClass}>
                {t('services')}
              </NavLink>
              <NavLink to="/become-provider" className={navLinkClass}>
                {t('becomeProvider')}
              </NavLink>
              <NavLink to="/how-it-works" className={navLinkClass}>
                {t('howItWorks')}
              </NavLink>
              <NavLink to="/contact" className={navLinkClass}>
                {t('helpContact')}
              </NavLink>
              <NavLink
                to="/ai-assistant"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-full transition ${
                    isActive
                      ? 'bg-teal-600 text-white'
                      : 'bg-teal-50 text-teal-700 hover:bg-teal-100'
                  }`
                }
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t('aiSuggestion')}
              </NavLink>
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-3">
            {/* City selector */}
            <div className="flex items-center gap-1 bg-slate-100 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700">
              <MapPin className="h-3.5 w-3.5 text-teal-600" />
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                aria-label="Select City"
                className="bg-transparent focus:outline-none cursor-pointer font-medium"
              >
                {SUPPORTED_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            {/* Language toggle */}
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              title="Switch English / Hindi"
            >
              <Globe className="h-3.5 w-3.5 text-brand-700" />
              {language === 'en' ? 'EN' : 'हिं'}
            </button>

            {user ? (
              <div className="flex items-center gap-2 relative">
                {/* Notification Bell */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen((o) => !o);
                      setProfileOpen(false);
                    }}
                    className="relative p-2 rounded-full text-slate-600 hover:bg-slate-100 transition"
                    aria-label="Notifications"
                  >
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50">
                      <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">Notifications</span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={async () => {
                              await markAllNotificationsReadApi();
                              void queryClient.invalidateQueries({ queryKey: ['notifications'] });
                            }}
                            className="text-xs font-semibold text-teal-600 hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-6 text-center text-xs text-slate-500">
                            No notifications yet.
                          </p>
                        ) : (
                          notifications.slice(0, 8).map((n) => (
                            <button
                              type="button"
                              key={n._id}
                              onClick={async () => {
                                if (!n.isRead) {
                                  await markNotificationReadApi(n._id);
                                  void queryClient.invalidateQueries({ queryKey: ['notifications'] });
                                }
                                setNotifOpen(false);
                                if (n.actionUrl) navigate(n.actionUrl);
                              }}
                              className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition ${
                                !n.isRead ? 'bg-brand-50/40' : ''
                              }`}
                            >
                              <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                              <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                                {n.message}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Profile dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen((o) => !o);
                      setNotifOpen(false);
                    }}
                    className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border border-slate-200 hover:bg-slate-50 transition"
                  >
                    <div className="h-7 w-7 rounded-full bg-brand-700 text-white text-xs font-bold flex items-center justify-center overflow-hidden">
                      {user.profileImage ? (
                        <img src={user.profileImage} alt={user.fullName} className="h-full w-full object-cover" />
                      ) : (
                        user.fullName.charAt(0).toUpperCase()
                      )}
                    </div>
                    <span className="text-sm font-semibold text-slate-800 max-w-[110px] truncate">
                      {user.fullName.split(' ')[0]}
                    </span>
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50">
                      <div className="px-4 py-2 border-b border-slate-100">
                        <p className="text-sm font-bold text-slate-900 truncate">{user.fullName}</p>
                        <p className="text-xs text-slate-500 capitalize">{user.role} Account</p>
                      </div>
                      <Link
                        to={dashboardPath}
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <LayoutDashboard className="h-4 w-4 text-brand-700" />
                        Dashboard
                      </Link>
                      {user.role === 'customer' && (
                        <Link
                          to="/dashboard?tab=profile"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                        >
                          <UserIcon className="h-4 w-4 text-teal-600" />
                          My Profile & Addresses
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-brand-800 hover:bg-brand-50 transition"
                >
                  {t('login')}
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-brand-700 text-white hover:bg-brand-800 shadow-sm transition"
                >
                  {t('register')}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="bg-slate-100 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-800"
            >
              {SUPPORTED_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={toggleLanguage}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold"
            >
              {language === 'en' ? 'Switch to हिंदी' : 'Switch to English'}
            </button>
          </div>
          <div className="flex flex-col gap-2">
            <Link to="/" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium">
              {t('home')}
            </Link>
            <Link to="/services" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium">
              {t('services')}
            </Link>
            <Link to="/become-provider" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium">
              {t('becomeProvider')}
            </Link>
            <Link to="/ai-assistant" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-semibold text-teal-700">
              {t('aiSuggestion')}
            </Link>
            <Link to="/how-it-works" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium">
              {t('howItWorks')}
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium">
              {t('helpContact')}
            </Link>
          </div>
          <div className="pt-2 border-t border-slate-100 flex gap-2">
            {user ? (
              <>
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-xl bg-brand-700 text-white text-sm font-semibold"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-4 py-2.5 rounded-xl border border-rose-200 text-rose-600 text-sm font-semibold"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
                >
                  {t('login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-xl bg-brand-700 text-white text-sm font-semibold"
                >
                  {t('register')}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
