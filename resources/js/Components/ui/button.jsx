import React from 'react';
import { cn } from '@/lib/utils';

const variantStyles = {
    default: 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90',
    destructive: 'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90',
    outline: 'border border-input bg-card hover:bg-accent hover:text-accent-foreground shadow-sm',
    secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
    ghost: 'hover:bg-accent hover:text-accent-foreground',
    success: 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700',
};

const sizeStyles = {
    default: 'h-10 sm:h-9 px-4 py-2 text-sm',
    sm: 'h-9 sm:h-8 rounded-lg px-3 text-xs',
    lg: 'h-11 sm:h-10 rounded-xl px-6 text-sm',
    icon: 'h-9 w-9 sm:h-8 sm:w-8 p-0',
};

export const Button = React.forwardRef(
    ({ className, variant = 'default', size = 'default', type = 'button', ...props }, ref) => (
        <button
            ref={ref}
            type={type}
            className={cn(
                'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
                variantStyles[variant] || variantStyles.default,
                sizeStyles[size] || sizeStyles.default,
                className
            )}
            {...props}
        />
    )
);

Button.displayName = 'Button';
