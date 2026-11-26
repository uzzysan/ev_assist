import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';

const IDEA_MIN = 20;
const IDEA_MAX = 5000;
const CONTACT_MAX = 200;

type SubmitState =
    | { phase: 'idle' }
    | { phase: 'sending' }
    | { phase: 'success'; issueNumber: number }
    | { phase: 'error'; message: string };

/** Formularz „Zgłoś pomysł" — zgłoszenie trafia na ten sam origin
 *  (POST /api/idea, idea-gateway) i ląduje jako issue z etykietą idea.
 *  Frontend nie zna sekretów i nie wybiera repozytorium. */
export const IdeaDialog: React.FC = () => {
    const { t } = useI18n();
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [open, setOpen] = useState(false);
    const [idea, setIdea] = useState('');
    const [contact, setContact] = useState('');
    const [submit, setSubmit] = useState<SubmitState>({ phase: 'idle' });
    const [fieldError, setFieldError] = useState<string | null>(null);

    const sending = submit.phase === 'sending';
    const success = submit.phase === 'success' ? submit.issueNumber : null;
    const error = submit.phase === 'error' ? submit.message : null;

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (sending) return;
        const text = idea.trim();
        if (text.length < IDEA_MIN) { setFieldError(t('ideaMin')); return; }
        if (idea.length > IDEA_MAX) { setFieldError(t('ideaMax')); return; }
        if (contact.length > CONTACT_MAX) { setFieldError(t('ideaContactMax')); return; }
        setFieldError(null);
        setSubmit({ phase: 'sending' });
        try {
            const response = await fetch('/api/idea', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    idea: text,
                    contact,
                    request_id: crypto.randomUUID(),
                    website: '',
                }),
            });
            const payload = await response.json().catch(() => null);
            if (response.ok && payload?.ok === true && Number.isInteger(payload.issue_number)) {
                setSubmit({ phase: 'success', issueNumber: payload.issue_number });
                setIdea('');
                setContact('');
                return;
            }
            if (response.status === 409) { setSubmit({ phase: 'error', message: t('ideaDuplicate') }); return; }
            if (response.status === 429) {
                const minutes = Math.max(1, Math.ceil((payload?.retry_after_seconds ?? 60) / 60));
                setSubmit({ phase: 'error', message: t('ideaRate', String(minutes)) });
                return;
            }
            setSubmit({ phase: 'error', message: t('ideaError') });
        } catch {
            setSubmit({ phase: 'error', message: t('ideaError') });
        }
    };

    const inputStyle: React.CSSProperties = {
        width: '100%',
        border: '1px solid var(--border-color)',
        borderRadius: 8,
        padding: '0.6rem 0.75rem',
        background: 'var(--input-bg)',
        color: 'var(--text-color)',
        font: 'inherit',
        boxSizing: 'border-box',
    };

    return (
        <>
            <button
                type="button"
                onClick={() => { setSubmit({ phase: 'idle' }); setFieldError(null); setOpen(true); }}
                style={{
                    background: 'none',
                    border: 'none',
                    color: 'inherit',
                    opacity: 0.6,
                    cursor: 'pointer',
                    font: 'inherit',
                    fontSize: '0.875rem',
                    textDecoration: 'underline',
                    textUnderlineOffset: 3,
                }}
            >
                {t('ideaButton')}
            </button>
            <dialog
                ref={dialogRef}
                onClose={() => setOpen(false)}
                aria-label={t('ideaTitle')}
                style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: 12,
                    background: 'var(--card-bg)',
                    color: 'var(--text-color)',
                    width: 'min(520px, calc(100vw - 32px))',
                    padding: '1.5rem',
                    boxSizing: 'border-box',
                }}
            >
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{t('ideaTitle')}</h2>
                <p style={{ margin: '0.5rem 0 1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>{t('ideaIntro')}</p>
                {success !== null ? (
                    <p style={{ padding: '0.6rem 0.75rem', border: '1px solid var(--primary-color)', borderRadius: 8, fontSize: '0.9rem' }} aria-live="polite">
                        {t('ideaSuccess', String(success))}
                    </p>
                ) : (
                    <form onSubmit={handleSubmit} noValidate>
                        <input type="text" name="website" value="" readOnly tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: 'none' }} />
                        <label htmlFor="idea-idea" style={{ display: 'block', margin: '0.75rem 0 0.35rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                            {t('ideaLabel')}
                        </label>
                        <textarea
                            id="idea-idea"
                            value={idea}
                            onChange={(e) => setIdea(e.target.value)}
                            minLength={IDEA_MIN}
                            maxLength={IDEA_MAX}
                            disabled={sending}
                            placeholder={t('ideaPlaceholder')}
                            style={{ ...inputStyle, minHeight: 128, resize: 'vertical' }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
                            <span style={{ color: '#b3543f', fontSize: '0.75rem' }} aria-live="polite">{fieldError ?? ''}</span>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{idea.length}/{IDEA_MAX}</span>
                        </div>
                        <label htmlFor="idea-contact" style={{ display: 'block', margin: '0.75rem 0 0.35rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                            {t('ideaLabelContact')}
                        </label>
                        <input
                            id="idea-contact"
                            type="text"
                            value={contact}
                            onChange={(e) => setContact(e.target.value)}
                            maxLength={CONTACT_MAX}
                            disabled={sending}
                            placeholder={t('ideaPlaceholderContact')}
                            style={inputStyle}
                        />
                        <p style={{ margin: '0.9rem 0 0', color: 'var(--text-muted)', fontSize: '0.75rem' }}>{t('ideaPrivacy')}</p>
                        <p style={{ margin: '0.6rem 0 0', color: '#b3543f', fontSize: '0.85rem', minHeight: '1em' }} aria-live="polite">{error ?? ''}</p>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: '1rem' }}>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                disabled={sending}
                                style={{
                                    borderRadius: 8, padding: '0.5rem 0.9rem', font: 'inherit', fontSize: '0.875rem',
                                    border: '1px solid var(--border-color)', background: 'transparent', color: 'var(--text-muted)', cursor: sending ? 'default' : 'pointer',
                                }}
                            >
                                {t('ideaClose')}
                            </button>
                            <button
                                type="submit"
                                disabled={sending}
                                style={{
                                    borderRadius: 8, padding: '0.5rem 0.9rem', font: 'inherit', fontSize: '0.875rem',
                                    border: '1px solid var(--primary-color)', background: 'var(--primary-color)',
                                    color: '#04211c', cursor: sending ? 'default' : 'pointer', opacity: sending ? 0.6 : 1,
                                }}
                            >
                                {sending ? t('ideaSending') : t('ideaSend')}
                            </button>
                        </div>
                    </form>
                )}
            </dialog>
        </>
    );
};
