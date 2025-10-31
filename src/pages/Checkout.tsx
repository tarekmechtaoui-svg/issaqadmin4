import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { createOrder, generateOrderNumber } from '../lib/supabase';
import { Check, AlertCircle } from 'lucide-react';
import type { ShippingAddress } from '../types/database';

import algeriaData from '../../algeria_cities.json';

export function Checkout() {
  const navigate = useNavigate();
  const { items, getSubtotal, clearCart } = useCart();
  const { t, isRTL } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderComplete, setOrderComplete] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const [selectedWilaya, setSelectedWilaya] = useState('');
  const [selectedDaira, setSelectedDaira] = useState('');
  const [selectedCommune, setSelectedCommune] = useState('');
  const [wilayas, setWilayas] = useState<Array<{ wilaya_code: string; wilaya_name: string }>>([]);
  const [dairas, setDairas] = useState<Array<{ daira_name: string }>>([]);
  const [communes, setCommunes] = useState<Array<{ id: number; commune_name: string; daira_name: string; wilaya_code: string; wilaya_name: string; }>>([]);

  const [formData, setFormData] = useState({
    customerName: '',
    fullName: '',
    country: 'Algeria',
    phone: '',
  });

  // Extract unique wilayas on component mount
  useEffect(() => {
    const uniqueWilayas = algeriaData.reduce<Array<{ wilaya_code: string; wilaya_name: string }>>((acc, item) => {
      if (!acc.find(w => w.wilaya_code === item.wilaya_code)) {
        acc.push({
          wilaya_code: item.wilaya_code,
          wilaya_name: item.wilaya_name
        });
      }
      return acc;
    }, []);
    
    setWilayas(uniqueWilayas);
  }, []);

  // Update dairas when wilaya changes
  useEffect(() => {
    if (selectedWilaya) {
      const filteredByWilaya = algeriaData.filter(item => item.wilaya_code === selectedWilaya);
      const uniqueDairas = filteredByWilaya.reduce<Array<{ daira_name: string }>>((acc, item) => {
        if (!acc.find(d => d.daira_name === item.daira_name)) {
          acc.push({ daira_name: item.daira_name });
        }
        return acc;
      }, []);
      setDairas(uniqueDairas);
      setSelectedDaira('');
      setSelectedCommune('');
      setCommunes([]);
    } else {
      setDairas([]);
      setSelectedDaira('');
      setCommunes([]);
      setSelectedCommune('');
    }
  }, [selectedWilaya]);

  // Update communes when daira changes
  useEffect(() => {
    if (selectedWilaya && selectedDaira) {
      const filteredCommunes = algeriaData.filter(
        item => item.wilaya_code === selectedWilaya && item.daira_name === selectedDaira
      );
      setCommunes(filteredCommunes);
      setSelectedCommune('');
    } else {
      setCommunes([]);
      setSelectedCommune('');
    }
  }, [selectedWilaya, selectedDaira]);

  const subtotal = getSubtotal();
  const shipping = subtotal > 50 ? 0 : 9.99;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  if (items.length === 0 && !orderComplete) {
    navigate('/cart');
    return null;
  }

  const validatePhoneNumber = (phone: string): boolean => {
    // Remove any spaces or special characters
    const cleanPhone = phone.replace(/\D/g, '');
    
    // Check if it's exactly 10 digits and starts with 05, 06, or 07
    const phoneRegex = /^(05|06|07)[0-9]{8}$/;
    return phoneRegex.test(cleanPhone);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    setFormData({
      ...formData,
      [name]: value,
    });

    // Validate phone number in real-time
    if (name === 'phone') {
      if (value === '') {
        setPhoneError(null);
      } else if (!validatePhoneNumber(value)) {
        setPhoneError(t('phoneErrorMsg'));
      } else {
        setPhoneError(null);
      }
    }
  };

  const handleWilayaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedWilaya(e.target.value);
  };

  const handleDairaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedDaira(e.target.value);
  };

  const handleCommuneChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedCommune(e.target.value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validate Algerian address
    if (!selectedWilaya || !selectedDaira || !selectedCommune) {
      setError(t('pleaseSuggestWilay'));
      setLoading(false);
      return;
    }

    // Validate phone number
    if (!validatePhoneNumber(formData.phone)) {
      setError(t('invalidPhone'));
      setLoading(false);
      return;
    }

    try {
      const selectedWilayaObj = wilayas.find(w => w.wilaya_code === selectedWilaya);
      const selectedCommuneObj = communes.find(c => c.id === parseInt(selectedCommune));

      const shippingAddress: ShippingAddress = {
        full_name: formData.fullName,
        address_line1: '', // Removed as requested
        address_line2: '', // Removed as requested
        city: selectedCommuneObj ? selectedCommuneObj.commune_name : '',
        state: selectedWilayaObj ? selectedWilayaObj.wilaya_name : '',
        postal_code: '', // Removed as requested
        country: formData.country,
        phone: formData.phone,
        wilaya: selectedWilayaObj ? selectedWilayaObj.wilaya_name : '',
        commune: selectedCommuneObj ? selectedCommuneObj.commune_name : '',
        daira: selectedCommuneObj ? selectedCommuneObj.daira_name : '',
      };

      const orderItems = items.map((item) => ({
        product_id: item.product.id,
        title: item.product.title,
        quantity: item.quantity,
        price: item.product.price,
        image: item.product.images[0],
      }));

      const newOrderNumber = generateOrderNumber();

      await createOrder({
        order_number: newOrderNumber,
        customer_name: formData.customerName,
        customer_email: '', // Removed as requested
        shipping_address: shippingAddress,
        phone_number: formData.phone,
        items: orderItems,
        subtotal,
        shipping,
        tax,
        total,
        status: 'pending',
      });

      setOrderNumber(newOrderNumber);
      setOrderComplete(true);
      clearCart();
    } catch (err) {
      console.error('Order creation failed:', err);
      setError('Failed to create order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (orderComplete) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
            <Check className="h-8 w-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('orderConfirmed')}</h2>
          <p className="text-gray-600 mb-4">{t('thankYou')}</p>
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-600 mb-1">{t('orderNumber')}</p>
            <p className="text-xl font-bold text-gray-900">{orderNumber}</p>
          </div>
          <p className="text-gray-600 mb-6">
            {t('weWillContact')} {formData.phone}
          </p>
          <button
            onClick={() => navigate('/')}
            className="w-full bg-[#0ea5a4] text-white py-3 rounded-lg font-semibold hover:bg-[#0d9492] transition-colors"
          >
            {t('continueShoppingBtn')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">{t('checkout')}</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm p-6 space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start space-x-3">
                  <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-red-900">{t('validation')}</h3>
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                </div>
              )}

              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-4">{t('contactInformation')}</h2>
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label htmlFor="customerName" className="block text-sm font-medium text-gray-700 mb-1">
                      {t('fullName')} *
                    </label>
                    <input
                      type="text"
                      id="customerName"
                      name="customerName"
                      required
                      value={formData.customerName}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0ea5a4] focus:border-transparent"
                      placeholder={t('fullName')}
                    />
                  </div>
                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                      {t('phone')} *
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      required
                      value={formData.phone}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0ea5a4] focus:border-transparent ${
                        phoneError ? 'border-red-300' : 'border-gray-300'
                      }`}
                      placeholder="05 XX XX XX XX"
                      pattern="[0-9]{10}"
                      maxLength={10}
                    />
                    {phoneError && (
                      <p className="text-red-600 text-xs mt-1">{phoneError}</p>
                    )}
                    <p className="text-gray-500 text-xs mt-1">
                      {t('mustBeTenDigits')}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-4">{t('shippingAddress')}</h2>
                <div className="space-y-4">
                  <div>
                    <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-1">
                      {t('recipientFullName')} *
                    </label>
                    <input
                      type="text"
                      id="fullName"
                      name="fullName"
                      required
                      value={formData.fullName}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0ea5a4] focus:border-transparent"
                      placeholder={t('recipientFullName')}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label htmlFor="wilaya" className="block text-sm font-medium text-gray-700 mb-1">
                        {t('wilaya')} *
                      </label>
                      <select
                        id="wilaya"
                        name="wilaya"
                        required
                        value={selectedWilaya}
                        onChange={handleWilayaChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0ea5a4] focus:border-transparent"
                      >
                        <option value="">{t('selectWilaya')}</option>
                        {wilayas.map(wilaya => (
                          <option key={wilaya.wilaya_code} value={wilaya.wilaya_code}>
                            {wilaya.wilaya_name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="daira" className="block text-sm font-medium text-gray-700 mb-1">
                        {t('daira')} *
                      </label>
                      <select
                        id="daira"
                        name="daira"
                        required
                        value={selectedDaira}
                        onChange={handleDairaChange}
                        disabled={!selectedWilaya}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0ea5a4] focus:border-transparent disabled:bg-gray-50 disabled:cursor-not-allowed"
                      >
                        <option value="">{t('selectDaira')}</option>
                        {dairas.map((daira, index) => (
                          <option key={index} value={daira.daira_name}>
                            {daira.daira_name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="commune" className="block text-sm font-medium text-gray-700 mb-1">
                        {t('commune')} *
                      </label>
                      <select
                        id="commune"
                        name="commune"
                        required
                        value={selectedCommune}
                        onChange={handleCommuneChange}
                        disabled={!selectedDaira}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0ea5a4] focus:border-transparent disabled:bg-gray-50 disabled:cursor-not-allowed"
                      >
                        <option value="">{t('selectCommune')}</option>
                        {communes.map(commune => (
                          <option key={commune.id} value={commune.id}>
                            {commune.commune_name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || phoneError !== null}
                className="w-full bg-[#0ea5a4] text-white py-3 rounded-lg font-semibold hover:bg-[#0d9492] transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                {loading ? t('processing') : t('placeOrder')}
              </button>
            </form>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6 sticky top-24">
              <h2 className="text-xl font-bold text-gray-900 mb-4">{t('orderSummary')}</h2>

              <div className="space-y-3 mb-4">
                {items.map((item) => (
                  <div key={item.product.id} className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      {item.product.title} x {item.quantity}
                    </span>
                    <span className="font-medium">DA {(item.product.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t pt-3 space-y-2">
                <div className="flex justify-between text-gray-600">
                  <span>{t('subtotal')}</span>
                  <span>DA {subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>{t('shipping')}</span>
                  <span>{shipping === 0 ? t('free') : `DA${shipping.toFixed(2)}`}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>{t('tax')}</span>
                  <span>DA {tax.toFixed(2)}</span>
                </div>
                <div className="border-t pt-2 flex justify-between text-lg font-bold text-gray-900">
                  <span>{t('total')}</span>
                  <span>DA {total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}