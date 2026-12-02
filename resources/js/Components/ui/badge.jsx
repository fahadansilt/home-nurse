import React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = {
    default: 'bg-slate-100 text-slate-800 border-slate-200',
    secondary: 'bg-slate-100 text-slate-600 border-slate-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    destructive: 'bg-rose-50 text-rose-700 border-rose-200',
    purple: 'bg-slate-100 text-slate-700 border-slate-300',
    outline: 'text-slate-700 border-slate-300 bg-white',
};

export function Badge({ className, variant = 'default', ...props }) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide transition-colors print:rounded print:px-1.5 print:py-0 print:text-[9px] print:font-semibold',
                badgeVariants[variant] || badgeVariants.default,
                className
            )}
            {...props}
        />
    );
}
