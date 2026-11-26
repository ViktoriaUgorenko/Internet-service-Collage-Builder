import { useState, useEffect } from 'react';
import { createTemplate, deleteTemplate, getTemplates, Template } from '../../../services/templates';
import { BuiltinTemplatesPanel } from './BuiltinTemplatesPanel';
import { ConfirmDialog } from '../modals/ConfirmDialog';

interface TemplatesPanelProps {
  onApply: (canvasData: object) => void;
  activeTemplateId: string | null;
  onToggleTemplate: (templateId: string, canvasData: object) => void;
  onTemplateDeleted: (templateId: string) => void;
  getCanvasData: () => object | null;
  getThumbnail: () => string;
  activeFrameIds: string[];
  onToggleFrame: (frameId: string, svgString: string) => void;
}

export function TemplatesPanel({
  onApply, activeTemplateId, onToggleTemplate, onTemplateDeleted,
  getCanvasData, getThumbnail, activeFrameIds, onToggleFrame,
}: TemplatesPanelProps) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [_error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [saving, setSaving] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<Template | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await getTemplates({ scope: 'my' });
      setTemplates(data);
    } catch {
      setError('Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const handleSave = async () => {
    if (!saveName.trim()) return;
    const canvasData = getCanvasData();
    if (!canvasData) return;
    setSaving(true);
    try {
      const template = await createTemplate({
        name: saveName.trim(),
        canvasData,
        thumbnailUrl: getThumbnail(),
        isPublic: false,
      });
      setTemplates(prev => [template, ...prev]);
      setSaveName('');
      setShowForm(false);
    } catch {
      setError('Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTemplateToDelete(templates.find(template => template.id === id) ?? null);
  };

  const confirmDelete = async () => {
    if (!templateToDelete) return;
    setDeleting(true);
    try {
      await deleteTemplate(templateToDelete.id);
      setTemplates(prev => prev.filter(template => template.id !== templateToDelete.id));
      onTemplateDeleted(templateToDelete.id);
      setTemplateToDelete(null);
    } catch {
      setError('Ошибка удаления');
    } finally {
      setDeleting(false);
    }
  };

  const handleApply = async (t: Template) => {
    console.log('Applying template:', t.name, 'template object:', t);
    
    if (t.canvasData) {
      let canvasData: any;
      
      // Если canvasData это строка (JSON), парсим её
      if (typeof t.canvasData === 'string') {
        try {
          canvasData = JSON.parse(t.canvasData);
          console.log('Parsed canvasData from string');
        } catch (error) {
          console.error('Failed to parse canvasData string:', error);
          return;
        }
      } else {
        canvasData = t.canvasData as any;
      }
      
      console.log('canvasData keys:', Object.keys(canvasData));
      
      // Убедимся, что canvasData содержит все необходимые поля
      if (!canvasData.version) {
        canvasData.version = '5.3.0';
      }
      if (!canvasData.width) {
        canvasData.width = 1080;
      }
      if (!canvasData.height) {
        canvasData.height = 1080;
      }
      if (!canvasData.objects) {
        canvasData.objects = [];
      }
      if (!canvasData.background) {
        canvasData.background = '#ffffff';
      }
      
      console.log('Processed canvasData:', {
        version: canvasData.version,
        width: canvasData.width,
        height: canvasData.height,
        objectsCount: canvasData.objects?.length || 0,
        background: canvasData.background
      });
      
      onToggleTemplate(t.id, canvasData);
    } else {
      console.error('Template has no canvasData:', t);
      // Попробуем загрузить полный шаблон по ID
      console.log('Attempting to load full template by ID:', t.id);
      const { getTemplateById } = await import('../../../services/templates');
      try {
        const fullTemplate = await getTemplateById(t.id);
        console.log('Full template loaded:', fullTemplate);
        if (fullTemplate.canvasData) {
          await handleApply(fullTemplate); // Рекурсивно применим с полными данными
        } else {
          console.error('Even full template has no canvasData');
        }
      } catch (error) {
        console.error('Failed to load full template:', error);
      }
    }
  };

  return (
    <div className="p-3 space-y-3">

      {/* Кнопка сброса / очистки холста */}
      <button onClick={() => {
          if (confirm('Очистить холст? Все несохраненные изменения будут потеряны.')) {
            // Получаем текущие размеры холста
            const currentData = getCanvasData();
            const width = (currentData as any)?.width || 1080;
            const height = (currentData as any)?.height || 1080;
            onApply({
              version: '5.3.0',
              width,
              height,
              background: '#ffffff',
              objects: [],
            });
          }
        }}
        className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-xl transition-all"
        style={{ border: '1px solid var(--border)', background: 'var(--white)', color: 'var(--text-2)' }}
        onMouseEnter={e => { e.currentTarget.style.background = 'var(--danger-bg)'; e.currentTarget.style.color = 'var(--danger)'; e.currentTarget.style.borderColor = 'var(--danger)'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'var(--white)'; e.currentTarget.style.color = 'var(--text-2)'; e.currentTarget.style.borderColor = 'var(--border)'; }}>
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
        Очистить холст
      </button>

      <button onClick={() => setShowForm(v => !v)}
        className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-xl transition-all"
        style={{ background: 'var(--accent)', color: 'white' }}
        onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-dark)')}
        onMouseLeave={e => (e.currentTarget.style.background = 'var(--accent)')}>
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"/>
        </svg>
        Сохранить текущий холст как шаблон
      </button>

      {/* Форма сохранения */}
      {showForm && (
        <div className="rounded-xl p-3 space-y-2" style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-light)' }}>
          <input value={saveName} onChange={e => setSaveName(e.target.value)}
            placeholder="Название шаблона"
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border outline-none"
            style={{ borderColor: 'var(--border)', background: 'var(--white)', color: 'var(--text)' }}
            onFocus={e => (e.target.style.borderColor = 'var(--accent)')}
            onBlur={e => (e.target.style.borderColor = 'var(--border)')}/>
          <div className="flex gap-2">
            <button onClick={handleSave} disabled={saving || !saveName.trim()}
              className="flex-1 py-1.5 text-xs font-medium rounded-lg transition-all text-white"
              style={{ background: 'var(--accent)' }}>
              {saving ? 'Сохранение...' : 'Сохранить'}
            </button>
            <button onClick={() => setShowForm(false)}
              className="px-3 py-1.5 text-xs rounded-lg transition-all"
              style={{ color: 'var(--text-3)' }}>
              Отмена
            </button>
          </div>
        </div>
      )}

      <div>
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-3)' }}>Рамки</p>
        <BuiltinTemplatesPanel activeFrameIds={activeFrameIds} onToggle={onToggleFrame}/>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-3)' }}>Шаблоны</p>
          {loading && (
            <div className="flex justify-center py-6">
              <div className="w-5 h-5 rounded-full border-2 animate-spin"
                style={{ borderColor: 'var(--border)', borderTopColor: 'var(--accent)' }}/>
            </div>
          )}

          {!loading && templates.length === 0 && (
            <div className="text-center py-8">
              <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                Шаблонов пока нет
              </p>
            </div>
          )}

          {!loading && templates.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {templates.map(t => (
                <div key={t.id}
                role="button"
                tabIndex={0}
                aria-pressed={activeTemplateId === t.id}
                className="group relative rounded-xl overflow-hidden cursor-pointer transition-all"
                style={{
                  border: `1px solid ${activeTemplateId === t.id ? 'var(--accent)' : 'var(--border-light)'}`,
                  background: activeTemplateId === t.id ? 'var(--accent-bg)' : undefined,
                  boxShadow: activeTemplateId === t.id ? '0 0 0 1px var(--accent)' : undefined,
                }}
                onClick={() => handleApply(t)}
                onKeyDown={e => {
                  if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    void handleApply(t);
                  }
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = activeTemplateId === t.id ? 'var(--accent)' : 'var(--accent-light)';
                  e.currentTarget.style.boxShadow = activeTemplateId === t.id ? '0 0 0 1px var(--accent)' : '0 2px 12px rgba(160,120,90,0.15)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = activeTemplateId === t.id ? 'var(--accent)' : 'var(--border-light)';
                  e.currentTarget.style.boxShadow = activeTemplateId === t.id ? '0 0 0 1px var(--accent)' : 'none';
                }}>
                {activeTemplateId === t.id && (
                  <span
                    className="absolute right-1.5 top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ background: 'var(--accent)' }}
                    aria-label="Шаблон применён">
                    ✓
                  </span>
                )}
                  {/* Превью */}
                  <div className="aspect-square overflow-hidden" style={{ background: 'var(--bg-2)' }}>
                    {t.thumbnailUrl ? (
                      <img src={t.thumbnailUrl} alt={t.name} className="w-full h-full object-cover"/>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-1 px-2"
                        style={{ background: '#ede5db' }}>
                        <span className="text-xs font-semibold text-center leading-tight"
                          style={{ color: 'rgba(0,0,0,0.5)', fontSize: 10 }}>
                          {t.name}
                        </span>
                        <span className="text-xs" style={{ color: 'rgba(0,0,0,0.3)', fontSize: 9 }}>
                          {t.category}
                        </span>
                      </div>
                    )}
                  </div>
                  {/* Инфо */}
                  <div className="px-2 py-1.5" style={{ background: 'var(--white)' }}>
                    <p className="text-xs font-medium truncate" style={{ color: 'var(--text)' }}>{t.name}</p>
                    <p className="text-xs" style={{ color: 'var(--text-3)' }}>{t.category}</p>
                  </div>
                  {/* Удалить (только свои) */}
                  {t.userId && (
                    <button onClick={e => handleDelete(t.id, e)}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white"
                      style={{ background: 'var(--danger)' }}>
                      ×
                    </button>
                  )}
                  {/* Hover overlay */}
                  <div className="absolute inset-0 pointer-events-none transition-all group-hover:bg-black/5"/>
                </div>
              ))}
            </div>
          )}
      </div>
      {templateToDelete && (
        <ConfirmDialog
          title="Удалить шаблон?"
          message={`Шаблон «${templateToDelete.name}» будет удалён без возможности восстановления.`}
          confirmLabel="Удалить"
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setTemplateToDelete(null)}
        />
      )}
    </div>
  );
}
