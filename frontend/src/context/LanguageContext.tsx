import React, { createContext, useContext, useState } from 'react';
import { Language, translations } from '../utils/i18n';

export const SUPPORTED_CITIES = [
  'Bhopal',
  'Indore',
  'Jabalpur',
  'Gwalior',
  'Ujjain',
  'Raipur',
  'Jaipur',
];

export const BHOPAL_LOCALITIES = [
  'Arera Colony',
  'MP Nagar',
  'Kolar Road',
  'Shahpura',
  'New Market',
  'BHEL',
  'Indrapuri',
  'Gulmohar',
  'TT Nagar',
  'Habibganj',
  'Ayodhya Bypass',
  'Bairagarh',
];

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
  selectedCity: string;
  setSelectedCity: (city: string) => void;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('lc_lang');
    return saved === 'hi' ? 'hi' : 'en';
  });

  const [selectedCity, setSelectedCityState] = useState<string>(() => {
    return localStorage.getItem('lc_city') || 'Bhopal';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('lc_lang', lang);
  };

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'hi' : 'en');
  };

  const setSelectedCity = (city: string) => {
    setSelectedCityState(city);
    localStorage.setItem('lc_city', city);
  };

  const t = (key: string) => translations[language][key] || translations.en[key] || key;

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        t,
        selectedCity,
        setSelectedCity,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
};
