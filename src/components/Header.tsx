import { Link } from 'react-router-dom';
import { ShoppingCart, Search } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useState } from 'react';
import logo from '../assets/logo.png';

export function Header() {
  const { getTotalItems } = useCart();
  const { t, isRTL } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/products?search=${encodeURIComponent(searchQuery)}`;
    }
  };

  return (
    <header className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`flex items-center justify-between h-16 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <Link to="/" className="flex items-center space-x-2">
            <img src={logo} alt="Issaq" className="h-16 object-contain" />
          </Link>

          <nav className={`hidden md:flex items-center space-x-8 ${isRTL ? 'flex-row-reverse space-x-reverse' : ''}`}>
            <Link to="/" className="text-gray-700 hover:text-[#0ea5a4] transition-colors">
              {t('home')}
            </Link>
            <Link to="/products" className="text-gray-700 hover:text-[#0ea5a4] transition-colors">
              {t('products')}
            </Link>
            <Link to="/products?category=phones" className="text-gray-700 hover:text-[#0ea5a4] transition-colors">
              {t('phones')}
            </Link>
            <Link to="/products?category=accessories" className="text-gray-700 hover:text-[#0ea5a4] transition-colors">
              {t('accessories')}
            </Link>
          </nav>

          <div className={`flex items-center space-x-4 ${isRTL ? 'flex-row-reverse space-x-reverse' : ''}`}>
            <form onSubmit={handleSearch} className="hidden md:block">
              <div className="relative">
                <input
                  type="text"
                  placeholder={t('searchPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0ea5a4] focus:border-transparent w-64 ${
                    isRTL ? 'text-right' : ''
                  }`}
                />
                <Search className={`absolute top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 ${isRTL ? 'right-3' : 'left-3'}`} />
              </div>
            </form>

            <LanguageSwitcher />

            <Link to="/cart" className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <ShoppingCart className="h-6 w-6 text-gray-700" />
              {getTotalItems() > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#0ea5a4] text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                  {getTotalItems()}
                </span>
              )}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
