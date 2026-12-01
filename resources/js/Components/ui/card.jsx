import React from 'react';
import { cn } from '@/lib/utils';

export function Card({ className, ...props }) {
    return (
        <div
            className={cn('rounded-2xl border border-slate-200/80 bg-card text-card-foreground shadow-sm', className)}
            {...props}
        />
    );
}

export function CardHeader({ className, ...props }) {
    return <div className={cn('flex flex-col space-y-1 p-5', className)} {...props} />;
}

export function CardTitle({ className, ...props }) {
    return <h3 className={cn('text-base font-bold leading-none tracking-tight text-slate-900', className)} {...props} />;
}

export function CardDescription({ className, ...props }) {
    return <p className={cn('text-xs text-muted-foreground', className)} {...props} />;
}

export function CardContent({ className, ...props }) {
    return <div className={cn('p-5 pt-0', className)} {...props} />;
}

export function CardFooter({ className, ...props }) {
    return <div className={cn('flex items-center p-5 pt-0', className)} {...props} />;
}
