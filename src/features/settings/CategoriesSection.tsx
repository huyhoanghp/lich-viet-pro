/**
 * Danh mục — CRUD trong Cài đặt (Phase 9A, LOG #045).
 * Thêm/sửa tên + màu, xóa (events/tasks về "Chưa phân loại").
 * Sync RT/cloud qua categoryService; lỗi trùng tên hiện inline.
 */
import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '../../i18n';
import { listCategories, saveCategory, deleteCategory } from '../categories/categoryService';
import type { EventCategory } from '../../db/types';

const NEW_COLORS = ['#2563EB', '#059669', '#EA580C', '#7C3AED', '#0D9488', '#DC2626', '#D97706', '#DB2777'];

export function CategoriesSection(): React.JSX.Element {
  const { t } = useI18n();
  const [cats, setCats] = useState<EventCategory[]>([]);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(NEW_COLORS[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('#2563EB');
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback((): void => {
    void listCategories().then(setCats).catch(() => {});
  }, []);
  useEffect(refresh, [refresh]);

  const handleAdd = (): void => {
    void (async () => {
      setError(null);
      try {
        await saveCategory({ name: newName, color: newColor });
        setNewName('');
        refresh();
      } catch (e) {
        setError(String((e as Error).message).includes('CATEGORY_DUPLICATE') ? t('settings.catDuplicate') : t('settings.catError'));
      }
    })();
  };

  const handleSaveEdit = (): void => {
    void (async () => {
      setError(null);
      try {
        await saveCategory({ id: editingId ?? undefined, name: editName, color: editColor });
        setEditingId(null);
        refresh();
      } catch (e) {
        setError(String((e as Error).message).includes('CATEGORY_DUPLICATE') ? t('settings.catDuplicate') : t('settings.catError'));
      }
    })();
  };

  const handleDelete = (id: string): void => {
    void deleteCategory(id).then(() => {
      refresh();
    });
  };

  return (
    <div className="card settings-card" data-testid="categories-section">
      {cats.map((c) =>
        editingId === c.id ? (
          <div key={c.id} className="settings-row cat-row" style={{ flexWrap: 'wrap' }}>
            <input
              aria-label={t('settings.catName')}
              className="input cat-name-input"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
            <input
              aria-label={t('settings.catColor')}
              className="cat-color-input"
              type="color"
              value={editColor}
              onChange={(e) => setEditColor(e.target.value)}
            />
            <button type="button" className="btn secondary" onClick={handleSaveEdit}>{t('common.save')}</button>
            <button type="button" className="btn ghost" onClick={() => setEditingId(null)}>{t('common.cancel')}</button>
          </div>
        ) : (
          <div key={c.id} className="settings-row cat-row">
            <span className="cat-name">
              <span className="cat-dot" style={{ background: c.color }} aria-hidden="true" />
              {c.name}
            </span>
            <span className="cat-actions">
              <button
                type="button"
                className="btn ghost"
                aria-label={`${t('common.edit')} ${c.name}`}
                onClick={() => {
                  setEditingId(c.id);
                  setEditName(c.name);
                  setEditColor(c.color);
                }}
              >
                {t('common.edit')}
              </button>
              <button
                type="button"
                className="btn ghost cat-del"
                aria-label={`${t('common.delete')} ${c.name}`}
                onClick={() => void handleDelete(c.id)}
              >
                {t('common.delete')}
              </button>
            </span>
          </div>
        ),
      )}
      <div className="settings-row cat-row" style={{ flexWrap: 'wrap' }}>
        <input
          aria-label={t('settings.catName')}
          className="input cat-name-input"
          placeholder={t('settings.catNewName')}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <input
          aria-label={t('settings.catColor')}
          className="cat-color-input"
          type="color"
          value={newColor}
          onChange={(e) => setNewColor(e.target.value)}
        />
        <button type="button" className="btn secondary" onClick={handleAdd}>{t('settings.catAdd')}</button>
      </div>
      {error ? (
        <div role="alert" className="settings-error">{error}</div>
      ) : null}
      <div className="muted settings-note">{t('settings.catNote')}</div>
    </div>
  );
}
