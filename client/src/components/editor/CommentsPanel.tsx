import { FormEvent, useEffect, useState } from 'react';
import {
  createProjectComment,
  createSharedProjectComment,
  getProjectComments,
  getSharedProjectComments,
  ProjectComment,
} from '../../services/projects';

interface CommentsPanelProps {
  projectId: string;
  shareToken?: string | null;
  projectTitle: string;
  onClose: () => void;
}

export function CommentsPanel({ projectId, shareToken, projectTitle, onClose }: CommentsPanelProps) {
  const [comments, setComments] = useState<ProjectComment[]>([]);
  const [authorName, setAuthorName] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let timer = 0;

    const pollComments = async () => {
      try {
        const nextComments = shareToken
          ? await getSharedProjectComments(shareToken)
          : await getProjectComments(projectId);
        if (active) {
          setComments(nextComments);
          setError('');
        }
      } catch {
        if (active) setError('Не удалось загрузить комментарии. Проверьте ссылку и подключение.');
      } finally {
        if (active) {
          setLoading(false);
          timer = window.setTimeout(pollComments, 2500);
        }
      }
    };

    pollComments();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [projectId, shareToken]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!content.trim() || sending) return;

    setSending(true);
    setError('');
    try {
      let comment: ProjectComment;
      if (shareToken) {
        comment = await createSharedProjectComment(shareToken, { authorName, content });
      } else {
        comment = await createProjectComment(projectId, { authorName, content });
      }
      setContent('');
      setComments(currentComments => [...currentComments, comment].slice(-100));
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || 'Не удалось отправить комментарий');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="presentation">
      <button
        type="button"
        aria-label="Закрыть комментарии"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
        style={{ background: 'rgba(0,0,0,0.35)' }}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="comments-title"
        className="relative flex h-full w-full max-w-md flex-col shadow-2xl"
        style={{ background: 'var(--white)' }}
      >
        <header
          className="flex items-start justify-between gap-4 border-b px-5 py-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="min-w-0">
            <h2 id="comments-title" className="text-base font-semibold" style={{ color: 'var(--text)' }}>
              Комментарии
            </h2>
            <p className="mt-1 truncate text-xs" style={{ color: 'var(--text-3)' }}>
              {projectTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-xl"
            style={{ color: 'var(--text-3)' }}
          >
            ×
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto p-5" aria-live="polite">
          {loading && <p className="text-sm" style={{ color: 'var(--text-3)' }}>Загрузка комментариев...</p>}
          {!loading && comments.length === 0 && !error && (
            <p className="text-center text-sm" style={{ color: 'var(--text-3)' }}>
              Пока нет комментариев. Оставьте первый!
            </p>
          )}
          {comments.map(comment => (
            <article
              key={comment.id}
              className="rounded-xl border p-3"
              style={{ borderColor: 'var(--border-light)', background: 'var(--bg-2)' }}
            >
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <p className="truncate text-xs font-semibold" style={{ color: 'var(--text)' }}>
                  {comment.authorName}
                </p>
                <time
                  className="flex-shrink-0 text-[11px]"
                  style={{ color: 'var(--text-3)' }}
                  dateTime={comment.createdAt}
                >
                  {new Date(comment.createdAt).toLocaleString()}
                </time>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm" style={{ color: 'var(--text-2)' }}>
                {comment.content}
              </p>
            </article>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-3 border-t p-5"
          style={{ borderColor: 'var(--border)' }}
        >
          {error && (
            <p role="alert" className="text-xs" style={{ color: 'var(--danger)' }}>
              {error}
            </p>
          )}
          <label className="block">
            <span className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-2)' }}>
              Ваше имя <span style={{ color: 'var(--text-3)' }}>(необязательно)</span>
            </span>
            <input
              value={authorName}
              onChange={event => setAuthorName(event.target.value)}
              maxLength={50}
              placeholder="Гость"
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
              style={{ color: 'var(--text)', borderColor: 'var(--border)', background: 'var(--white)' }}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium" style={{ color: 'var(--text-2)' }}>
              Комментарий
            </span>
            <textarea
              value={content}
              onChange={event => setContent(event.target.value)}
              maxLength={1000}
              required
              rows={3}
              placeholder="Напишите комментарий..."
              className="w-full resize-none rounded-lg border px-3 py-2 text-sm outline-none"
              style={{ color: 'var(--text)', borderColor: 'var(--border)', background: 'var(--white)' }}
            />
          </label>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs" style={{ color: 'var(--text-3)' }}>
              {content.length}/1000
            </span>
            <button
              type="submit"
              disabled={sending || !content.trim()}
              className="rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              style={{ background: 'var(--accent)' }}
            >
              {sending ? 'Отправка...' : 'Отправить'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
