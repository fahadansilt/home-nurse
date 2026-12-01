import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Dialog({ open, onClose, title, description, maxWidth = 'max-w-lg', children }) {
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose?.();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4 backdrop-blur-sm overflow-y-auto"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose?.();
            }}
        >
            <div
                className={cn(
                    'relative w-full rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white p-4 pb-6 sm:p-6 shadow-2xl max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95',
                    maxWidth
                )}
            >
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200 sm:hidden" />

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close dialog"
                    className="absolute right-4 top-4 rounded-full bg-slate-100 p-2 sm:p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 transition-colors"
                >
                    <X className="h-4 w-4" />
                </button>

                {(title || description) && (
                    <div className="mb-4 sm:mb-5 pr-10 space-y-1">
                        {title && <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">{title}</h3>}
                        {description && <p className="text-xs text-slate-500 leading-relaxed">{description}</p>}
                    </div>
                )}

                {children}
            </div>
        </div>
    );
}
