import React, { useEffect, useState } from 'react';
import { Star, X } from 'lucide-react';
import { formatPKR, getEffectivePrice } from '../../data/catalog';
import { sanitizeText } from '../../lib/sanitize';
import {
  AdminSession,
  CategoryInfo,
  CustomerReview,
  DemoOrder,
  OrderStatus,
  Product,
} from '../../types/store';
import { ProductImage } from '../ProductImage';

export const ProductInspectModal: React.FC<{
  product: Product | null;
  categories: CategoryInfo[];
  onEdit: (product: Product) => void;
  onClose: () => void;
}> = ({ product, categories, onEdit, onClose }) => {
  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;
  const catName = categories.find((c) => c.id === product.category)?.name || product.category;
  const effectivePrice = getEffectivePrice(product);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Product details"
    >
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-slate-500">{product.sku}</p>
            <h3 className="font-display text-lg font-bold text-slate-900">{product.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid sm:grid-cols-12 gap-4">
            <div className="sm:col-span-5 aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
              <ProductImage src={product.image} alt={product.name} />
            </div>
            <div className="sm:col-span-7 space-y-2 text-sm">
              <p className="text-xs text-slate-500">
                Category: <span className="font-semibold text-slate-800">{catName}</span>
              </p>
              <div className="flex items-baseline gap-2 tabular-nums">
                <span className="text-xl font-bold text-slate-900">{formatPKR(effectivePrice)}</span>
                {product.discountPrice && product.discountPrice < product.price && (
                  <span className="text-xs text-slate-400 line-through">
                    {formatPKR(product.price)}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 tabular-nums">
                Stock: <span className="font-semibold text-slate-900">{product.stock}</span> · Rating:{' '}
                <span className="font-semibold text-slate-900">{product.rating.toFixed(1)}</span> ({product.reviewCount} reviews)
              </p>
              <p className="text-xs text-slate-500">
                Slug: <span className="font-mono">{product.slug}</span>
              </p>
              <p className="text-xs text-slate-500">
                Created: {new Date(product.createdAt).toLocaleString('en-PK')}
              </p>
              {product.updatedAt && (
                <p className="text-xs text-slate-500">
                  Last Updated: {new Date(product.updatedAt).toLocaleString('en-PK')}
                </p>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Description
            </p>
            <p className="text-sm text-slate-700 leading-relaxed">{product.description}</p>
          </div>

          {product.highlights.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Highlights
              </p>
              <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                {product.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          )}

          {product.variations.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Variations
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variations.map((v) => (
                  <span
                    key={v.name}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium border border-slate-200 rounded-md bg-slate-50"
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-slate-300"
                      style={{ backgroundColor: v.hex }}
                    />
                    {v.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(product);
            }}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800"
          >
            Edit Product
          </button>
        </div>
      </div>
    </div>
  );
};

const ORDER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Preparing Shipment',
  'Dispatched',
  'Delivered',
  'Cancelled',
];

export const OrderInspectModal: React.FC<{
  order: DemoOrder | null;
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  onClose: () => void;
}> = ({ order, onUpdateStatus, onClose }) => {
  useEffect(() => {
    if (!order) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Order details"
    >
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-mono text-slate-500">{order.orderId}</p>
            <h3 className="font-display text-lg font-bold text-slate-900">
              {order.customer.fullName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          <div className="grid sm:grid-cols-2 gap-4 text-sm bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Shipping Details
              </p>
              <p className="font-semibold text-slate-900">{order.customer.fullName}</p>
              <p className="text-slate-600 tabular-nums">{order.customer.phone}</p>
              <p className="text-slate-600">{order.customer.address}</p>
              <p className="text-slate-600">
                {order.customer.area}, {order.customer.city}
              </p>
              {order.customer.notes && (
                <p className="text-xs text-slate-500 pt-1">Notes: {order.customer.notes}</p>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Order Status
              </p>
              <select
                value={order.status}
                onChange={(e) => onUpdateStatus(order.orderId, e.target.value as OrderStatus)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-medium"
              >
                {ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-600">
                Payment: {order.customer.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Transfer'}
              </p>
              <p className="text-xs text-slate-500">
                Placed: {new Date(order.createdAt).toLocaleString('en-PK')}
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {order.items.map((item) => (
              <div
                key={`${item.productId}-${item.variation}`}
                className="p-3 flex items-center gap-3 bg-white"
              >
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                  <ProductImage src={item.image} alt={item.name} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
                  <p className="text-xs text-slate-500">
                    {item.variation} · Qty {item.quantity} × {formatPKR(item.unitPrice)}
                  </p>
                </div>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {formatPKR(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatPKR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Shipping</span>
              <span className="tabular-nums">
                {order.shippingFee === 0 ? 'Free' : formatPKR(order.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
              <span>Total</span>
              <span className="tabular-nums">{formatPKR(order.total)}</span>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export const ReviewEditModal: React.FC<{
  open: boolean;
  editingReview: CustomerReview | null;
  onSave: (review: CustomerReview) => void;
  onClose: () => void;
}> = ({ open, editingReview, onSave, onClose }) => {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [city, setCity] = useState('Lahore');
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingReview) {
      setName(editingReview.name);
      setRole(editingReview.role);
      setCity(editingReview.city);
      setRating(editingReview.rating);
      setQuote(editingReview.quote);
    } else {
      setName('');
      setRole('Parent / Student');
      setCity('Lahore');
      setRating(5);
      setQuote('');
    }
  }, [open, editingReview]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(name, 80);
    const cleanRole = sanitizeText(role, 80);
    const cleanCity = sanitizeText(city, 60);
    const cleanQuote = sanitizeText(quote, 400);
    if (cleanName.length < 2 || cleanQuote.length < 10) {
      setError('Enter reviewer name and at least 10 characters for the review quote.');
      return;
    }
    onSave({
      id: editingReview?.id || `rev-${Date.now()}`,
      name: cleanName,
      role: cleanRole || 'Customer',
      city: cleanCity || 'Pakistan',
      rating: Math.min(5, Math.max(1, rating)),
      quote: cleanQuote,
      createdAt: editingReview?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={editingReview ? 'Edit Customer Review' : 'Add Customer Review'}
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-slate-900">
            {editingReview ? 'Edit Customer Review' : 'Add Customer Review'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-3.5 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Customer Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Usman Raza"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Parent / Student"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Karachi"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Rating</label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setRating(num)}
                  className="p-1"
                  aria-label={`Set ${num} stars`}
                >
                  <Star
                    className={`w-5 h-5 ${
                      num <= rating ? 'text-amber-500 fill-amber-500' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Review Quote *
            </label>
            <textarea
              rows={3}
              required
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              placeholder="Write verified customer feedback..."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-300 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800"
            >
              Save Review
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const AdminProfileModal: React.FC<{
  open: boolean;
  session: AdminSession;
  onUpdateProfile: (params: { displayName: string }) => { ok: boolean; error?: string };
  onClose: () => void;
}> = ({ open, session, onUpdateProfile, onClose }) => {
  const [displayName, setDisplayName] = useState(session.displayName);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      setDisplayName(session.displayName);
      setError('');
    }
  }, [open, session]);

  if (!open) return null;

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = onUpdateProfile({ displayName });
    if (!res.ok) {
      setError(res.error || 'Unable to update profile.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Administrator profile settings"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Authorized Administrator Profile
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Display Name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Authorized Admin Email (Locked)
              </label>
              <input
                type="email"
                readOnly
                disabled
                value={session.email}
                className="w-full px-3 py-2 text-sm border border-slate-200 bg-slate-50 text-slate-600 rounded-lg cursor-not-allowed"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Access credentials are locked to this authorized administrator account.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
              >
                Save Display Name
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
