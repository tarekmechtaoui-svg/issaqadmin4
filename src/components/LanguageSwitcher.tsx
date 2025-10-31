import { Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { Language } from '../lib/translations';

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage();

  const languages: { code: Language; label: string }[] = [
    { code: 'en', label: t('english') },
    { code: 'fr', label: t('french') },
    { code: 'ar', label: t('arabic') },
  ];

  return (
    <div className="flex items-center space-x-2">
      <Globe className="h-5 w-5 text-gray-700" />
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value as Language)}
        className="px-3 py-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0ea5a4] focus:border-transparent text-sm bg-white"
      >
        {languages.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.label}
          </option>
        ))}
      </select>
    </div>
  );
}
