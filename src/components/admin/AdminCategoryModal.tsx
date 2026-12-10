import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { STUDIO_IMAGE_PRESETS } from '../../data/catalog';
import { isSafeImageUrl, sanitizeSlug, sanitizeText } from '../../lib/sanitize';
import { CategoryInfo } from '../../types/store';
import { ProductImage } from '../ProductImage';

interface AdminCategoryModalProps {
  open: boolean;
  editingCategory: CategoryInfo | null;
  existingCategories: CategoryInfo[];
  onSave: (category: CategoryInfo) => void;
  onClose: () => void;
}

export const AdminCategoryModal: React.FC<AdminCategoryModalProps> = ({
  open,
  editingCategory,
  existingCategories,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(STUDIO_IMAGE_PRESETS[0]?.url || '');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingCategory) {
      setName(editingCategory.name);
      setShortName(editingCategory.shortName);
      setDescription(editingCategory.description);
      setImage(editingCategory.image);
    } else {
      setName('');
      setShortName('');
      setDescription('');
      setImage(STUDIO_IMAGE_PRESETS[0]?.url || '');
    }
  }, [open, editingCategory]);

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
    const cleanShort = sanitizeText(shortName, 40) || cleanName;
    const cleanDesc = sanitizeText(description, 240);

    if (cleanName.length < 2) {
      setError('Category name must be at least 2 characters.');
      return;
    }
    const duplicate = existingCategories.some(
      (c) => c.name.toLowerCase() === cleanName.toLowerCase() && c.id !== editingCategory?.id
    );
    if (duplicate) {
      setError(`Category "${cleanName}" already exists.`);
      return;
    }
    if (!isSafeImageUrl(image)) {
      setError('Please select a studio preset or enter a valid http(s) image URL.');
      return;
    }

    const baseId = editingCategory?.id || sanitizeSlug(cleanShort) || `cat-${Date.now()}`;
    const idExists = !editingCategory && existingCategories.some((c) => c.id === baseId);
    const finalId = idExists ? `${baseId}-${Date.now().toString().slice(-4)}` : baseId;

    onSave({
      id: finalId,
      name: cleanName,
      shortName: cleanShort,
      description: cleanDesc || `Explore ${cleanName} supplies.`,
      image: image.trim(),
      createdAt: editingCategory?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={editingCategory ? 'Edit Category' : 'Add Category'}
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900">
            {editingCategory ? `Edit Category — ${editingCategory.shortName}` : 'Add New Category'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close category modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-800 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Category Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Exam Boards & Clipboards"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Short Label (for grid cards) *
            </label>
            <input
              type="text"
              required
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              placeholder="e.g. Clipboards"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Short Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe items in this department..."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-12 gap-3 items-center p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="col-span-4 aspect-[4/3] rounded-lg overflow-hidden bg-white border border-slate-200">
              <ProductImage src={image} alt={name || 'Category preview'} />
            </div>
            <div className="col-span-8 space-y-2">
              <select
                value={STUDIO_IMAGE_PRESETS.some((p) => p.url === image) ? image : ''}
                onChange={(e) => {
                  if (e.target.value) setImage(e.target.value);
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="">Custom image URL...</option>
                {STUDIO_IMAGE_PRESETS.map((preset) => (
                  <option key={preset.url} value={preset.url}>
                    {preset.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="Image URL"
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800"
            >
              {editingCategory ? 'Save Category' : 'Create Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
