import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { STUDIO_IMAGE_PRESETS } from '../../data/catalog';
import {
  isSafeImageUrl,
  isValidHexColor,
  sanitizeSlug,
  sanitizeText,
} from '../../lib/sanitize';
import { CategoryInfo, Product, ProductVariation } from '../../types/store';
import { ProductImage } from '../ProductImage';

interface AdminProductModalProps {
  open: boolean;
  editingProduct: Product | null;
  categories: CategoryInfo[];
  existingProducts: Product[];
  onSave: (product: Product) => void;
  onClose: () => void;
}

export const AdminProductModal: React.FC<AdminProductModalProps> = ({
  open,
  editingProduct,
  categories,
  existingProducts,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('500');
  const [discountPrice, setDiscountPrice] = useState('');
  const [stock, setStock] = useState('25');
  const [rating, setRating] = useState('4.8');
  const [reviewCount, setReviewCount] = useState('12');
  const [image, setImage] = useState(STUDIO_IMAGE_PRESETS[0]?.url || '');
  const [description, setDescription] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [variations, setVariations] = useState<ProductVariation[]>([
    { name: 'Standard', hex: '#1D4ED8' },
  ]);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isRecommended, setIsRecommended] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingProduct) {
      setName(editingProduct.name);
      setSku(editingProduct.sku);
      setCategory(editingProduct.category);
      setPrice(String(editingProduct.price));
      setDiscountPrice(editingProduct.discountPrice ? String(editingProduct.discountPrice) : '');
      setStock(String(editingProduct.stock));
      setRating(String(editingProduct.rating));
      setReviewCount(String(editingProduct.reviewCount));
      setImage(editingProduct.image);
      setDescription(editingProduct.description);
      setHighlightsText(editingProduct.highlights.join('\n'));
      setVariations(
        editingProduct.variations.length > 0
          ? editingProduct.variations
          : [{ name: 'Standard', hex: '#1D4ED8' }]
      );
      setIsBestSeller(Boolean(editingProduct.isBestSeller));
      setIsNewArrival(Boolean(editingProduct.isNewArrival));
      setIsFeatured(Boolean(editingProduct.isFeatured));
      setIsRecommended(Boolean(editingProduct.isRecommended));
    } else {
      const defaultCat = categories[0]?.id || 'pens-markers';
      setName('');
      setSku(`QP-${Math.floor(1000 + Math.random() * 9000)}`);
      setCategory(defaultCat);
      setPrice('650');
      setDiscountPrice('');
      setStock('30');
      setRating('4.8');
      setReviewCount('10');
      setImage(categories[0]?.image || STUDIO_IMAGE_PRESETS[0]?.url || '');
      setDescription('');
      setHighlightsText('Durable school-grade build\nCash on Delivery eligible');
      setVariations([{ name: 'Standard', hex: '#1D4ED8' }]);
      setIsBestSeller(false);
      setIsNewArrival(true);
      setIsFeatured(false);
      setIsRecommended(false);
    }
  }, [open, editingProduct, categories]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleAddVariation = () => {
    setVariations((prev) => [...prev, { name: 'New Option', hex: '#334155' }]);
  };

  const handleVariationChange = (index: number, field: keyof ProductVariation, val: string) => {
    setVariations((prev) =>
      prev.map((v, idx) => (idx === index ? { ...v, [field]: val } : v))
    );
  };

  const handleRemoveVariation = (index: number) => {
    if (variations.length <= 1) return;
    setVariations((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(name, 140);
    const cleanSku = sanitizeText(sku, 40).toUpperCase();
    const cleanDesc = sanitizeText(description, 1000);
    const numPrice = Number(price);
    const numDiscount = discountPrice.trim() ? Number(discountPrice) : undefined;
    const numStock = Number(stock);
    const numRating = Number(rating);
    const numReviews = Number(reviewCount);

    if (cleanName.length < 3) {
      setError('Product name must be at least 3 characters.');
      return;
    }
    if (cleanSku.length < 2) {
      setError('Please enter a valid SKU code.');
      return;
    }
    const duplicateSku = existingProducts.some(
      (p) => p.sku.toLowerCase() === cleanSku.toLowerCase() && p.id !== editingProduct?.id
    );
    if (duplicateSku) {
      setError(`SKU "${cleanSku}" already belongs to another product.`);
      return;
    }
    const duplicateName = existingProducts.some(
      (p) => p.name.toLowerCase() === cleanName.toLowerCase() && p.id !== editingProduct?.id
    );
    if (duplicateName) {
      setError(`A product named "${cleanName}" already exists.`);
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      setError('Price in PKR must be greater than zero.');
      return;
    }
    if (
      numDiscount !== undefined &&
      (!Number.isFinite(numDiscount) || numDiscount <= 0 || numDiscount >= numPrice)
    ) {
      setError('Discount price must be greater than 0 and less than the regular price.');
      return;
    }
    if (!Number.isFinite(numStock) || numStock < 0) {
      setError('Stock cannot be negative.');
      return;
    }
    if (!isSafeImageUrl(image)) {
      setError('Please pick a studio preset or enter a valid http(s) image URL.');
      return;
    }
    if (cleanDesc.length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }

    const cleanHighlights = highlightsText
      .split('\n')
      .map((line) => sanitizeText(line, 120))
      .filter(Boolean);

    const cleanVariations: ProductVariation[] = variations
      .map((v) => ({
        name: sanitizeText(v.name, 60) || 'Standard',
        hex: isValidHexColor(v.hex) ? v.hex : '#1D4ED8',
      }))
      .slice(0, 8);

    const baseSlug = sanitizeSlug(cleanName) || `item-${Date.now()}`;
    const slugConflict = existingProducts.some(
      (p) => p.slug === baseSlug && p.id !== editingProduct?.id
    );
    const finalSlug = editingProduct
      ? editingProduct.slug
      : slugConflict
      ? `${baseSlug}-${Date.now().toString().slice(-4)}`
      : baseSlug;

    const now = new Date().toISOString();

    const validCat = categories.some((c) => c.id === category)
      ? category
      : categories[0]?.id || 'pens-markers';

    const product: Product = {
      id: editingProduct?.id || `prod-${Date.now()}`,
      slug: finalSlug,
      sku: cleanSku,
      name: cleanName,
      category: validCat,
      description: cleanDesc,
      highlights: cleanHighlights.length > 0 ? cleanHighlights : ['Cash on Delivery eligible'],
      price: Math.round(numPrice),
      discountPrice: numDiscount ? Math.round(numDiscount) : undefined,
      rating: Number.isFinite(numRating) ? Math.min(5, Math.max(1, Number(numRating.toFixed(1)))) : 4.8,
      reviewCount: Number.isFinite(numReviews) && numReviews >= 0 ? Math.round(numReviews) : 0,
      variations: cleanVariations,
      stock: Math.round(numStock),
      image: image.trim(),
      isBestSeller,
      isNewArrival,
      isFeatured,
      isRecommended,
      createdAt: editingProduct?.createdAt || now,
      updatedAt: now,
    };

    onSave(product);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={editingProduct ? 'Edit Product' : 'Add New Product'}
    >
      <div className="w-full max-w-3xl max-h-[90vh] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <h2 className="font-display text-lg font-bold text-slate-900">
            {editingProduct ? `Edit Product — ${editingProduct.name}` : 'Add New Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="px-4 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-800 font-medium">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-12 gap-4">
            <div className="sm:col-span-8">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Oxford Hardcover Physics Register"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                SKU Code *
              </label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="QP-NB-801"
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Price (PKR) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3.5 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Discount Price (Optional)
              </label>
              <input
                type="number"
                min="1"
                value={discountPrice}
                onChange={(e) => setDiscountPrice(e.target.value)}
                placeholder="Leave blank if none"
                className="w-full px-3.5 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Stock Quantity *
              </label>
              <input
                type="number"
                min="0"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3.5 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rating (1.0 – 5.0)
              </label>
              <input
                type="number"
                step="0.1"
                min="1"
                max="5"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="w-full px-3.5 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Review Count
              </label>
              <input
                type="number"
                min="0"
                value={reviewCount}
                onChange={(e) => setReviewCount(e.target.value)}
                className="w-full px-3.5 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* Image Picker & Preview */}
          <div className="grid sm:grid-cols-12 gap-4 items-center p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="sm:col-span-3">
              <div className="aspect-[4/3] rounded-lg overflow-hidden bg-white border border-slate-200">
                <ProductImage src={image} alt={name || 'Preview'} />
              </div>
            </div>
            <div className="sm:col-span-9 space-y-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Choose Studio Product Photo
                </label>
                <select
                  value={STUDIO_IMAGE_PRESETS.some((p) => p.url === image) ? image : ''}
                  onChange={(e) => {
                    if (e.target.value) setImage(e.target.value);
                  }}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value="">Custom image URL...</option>
                  {STUDIO_IMAGE_PRESETS.map((preset) => (
                    <option key={preset.url} value={preset.url}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Or Image URL (https:// or /src/assets/images/...) *
                </label>
                <input
                  type="text"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description *
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detailed product specifications, paper GSM, dimensions, or age suitability..."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Key Highlights (One per line)
            </label>
            <textarea
              rows={2}
              value={highlightsText}
              onChange={(e) => setHighlightsText(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Variations */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Color / Style Variations
              </label>
              <button
                type="button"
                onClick={handleAddVariation}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Variation
              </button>
            </div>
            <div className="space-y-2">
              {variations.map((v, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="color"
                    value={isValidHexColor(v.hex) ? v.hex : '#1D4ED8'}
                    onChange={(e) => handleVariationChange(idx, 'hex', e.target.value)}
                    aria-label="Variation color"
                    className="w-9 h-9 p-0.5 rounded border border-slate-300 bg-white shrink-0"
                  />
                  <input
                    type="text"
                    value={v.name}
                    onChange={(e) => handleVariationChange(idx, 'name', e.target.value)}
                    placeholder="Variation name"
                    className="flex-1 min-w-0 px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                  />
                  {variations.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveVariation(idx)}
                      aria-label="Remove variation"
                      className="p-2 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Merchandising Flags */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200">
            {[
              { label: 'Best Seller', checked: isBestSeller, set: setIsBestSeller },
              { label: 'New Arrival', checked: isNewArrival, set: setIsNewArrival },
              { label: 'Featured Essential', checked: isFeatured, set: setIsFeatured },
              { label: 'Recommended', checked: isRecommended, set: setIsRecommended },
            ].map((flag) => (
              <label
                key={flag.label}
                className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={flag.checked}
                  onChange={(e) => flag.set(e.target.checked)}
                  className="accent-blue-700 rounded"
                />
                {flag.label}
              </label>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800"
            >
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
