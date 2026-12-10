import React, { useState } from 'react';
import { CheckCircle2, Clock, ExternalLink, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { getWhatsAppBaseUrl } from '../data/catalog';
import { sanitizeText } from '../lib/sanitize';
import { useStore } from '../context/StoreContext';

export const ContactPage: React.FC = () => {
  const { store, showToast } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Lahore');
  const [message, setMessage] = useState('');
  const [preparedLink, setPreparedLink] = useState<string | null>(null);

  const whatsappHref = getWhatsAppBaseUrl(store.siteContent.whatsappDisplay);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(name, 80);
    const cleanPhone = sanitizeText(phone, 24);
    const cleanCity = sanitizeText(city, 60) || 'Pakistan';
    const cleanMessage = sanitizeText(message, 600);

    if (cleanName.length < 2 || cleanMessage.length < 5) {
      showToast('Please enter your name and a short message.', 'error');
      return;
    }

    const text = encodeURIComponent(
      `Assalam-o-Alaikum ${store.siteContent.brandName}!\nName: ${cleanName}\nPhone: ${cleanPhone || 'N/A'}\nCity: ${cleanCity}\nMessage: ${cleanMessage}`
    );
    setPreparedLink(`${whatsappHref}?text=${text}`);
    showToast('Inquiry ready! Click Open WhatsApp Chat below to send.');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      <div className="pb-6 border-b border-slate-200">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 mb-1">
          Customer Support
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Contact {store.siteContent.brandName}
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
          Need help with a school booklist, bulk classroom stationery quote, or Cash on Delivery tracking? Message us directly on WhatsApp or prepare an inquiry below.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">WhatsApp Order Desk</h2>
                <p className="text-sm text-slate-600 mt-0.5 tabular-nums">
                  {store.siteContent.whatsappDisplay}
                </p>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Chat on WhatsApp
                </a>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Phone Support</h2>
                <a
                  href={`tel:${store.siteContent.whatsappDisplay.replace(/\s+/g, '')}`}
                  className="text-sm text-blue-700 font-medium hover:underline tabular-nums mt-0.5 inline-block"
                >
                  {store.siteContent.whatsappDisplay}
                </a>
                <p className="text-xs text-slate-500 mt-0.5">
                  Direct voice &amp; WhatsApp support for parents and schools
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Nationwide Dispatch</h2>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Delivering Cash on Delivery parcels across Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar, and all major Pakistani cities.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Support Hours</h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {store.siteContent.supportHours}
                </p>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Send a School Supply or Order Inquiry
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Prepare your list or question below and send directly in WhatsApp with our store team.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Your Name *
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setPreparedLink(null);
                }}
                placeholder="e.g. Bilal Ahmed"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="contact-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Phone / WhatsApp Number
              </label>
              <input
                id="contact-phone"
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setPreparedLink(null);
                }}
                placeholder="03XX-XXXXXXX"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="contact-city" className="block text-xs font-semibold text-slate-700 mb-1.5">
              City
            </label>
            <input
              id="contact-city"
              type="text"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setPreparedLink(null);
              }}
              placeholder="Lahore / Karachi / Islamabad"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Your Message or School List *
            </label>
            <textarea
              id="contact-message"
              rows={4}
              required
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setPreparedLink(null);
              }}
              placeholder="Ask about product availability, bulk notebooks, or custom school kits..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
            >
              <Send className="w-4 h-4" />
              Prepare WhatsApp Inquiry
            </button>

            {preparedLink && (
              <a
                href={preparedLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                Open WhatsApp Chat
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
