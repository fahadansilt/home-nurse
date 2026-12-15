import React, { useEffect, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import {
    LayoutDashboard,
    ClipboardList,
    ReceiptText,
    Users,
    HeartHandshake,
    Inbox,
    Globe,
    LogOut,
    ChevronRight,
    Menu,
    X,
    Phone,
    ShieldCheck,
    PlusCircle,
    BookOpen,
    History,
    CheckCircle2,
    AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/Components/ui/button';

export default function AdminLayout({ children, title = 'Admin Portal', subtitle, openNewBookingModal, headerActions }) {
    const { auth, flash = {}, sidebarCounts } = usePage().props;
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [dismissedFlash, setDismissedFlash] = useState(false);
    const currentUrl = typeof window !== 'undefined' ? window.location.pathname : '';

    useEffect(() => {
        setDismissedFlash(false);
    }, [flash?.success, flash?.error]);

    const navItems = [
        { label: 'Executive Dashboard', href: '/dashboard', icon: LayoutDashboard },
        {
            label: 'Duty & Booking Ledger',
            href: '/admin/ledger',
            icon: ClipboardList,
            count: sidebarCounts?.activeBookings,
            countTone: 'bg-blue-500/20 text-cyan-300',
        },
        { label: 'Accounting Cashbook', href: '/admin/accounting', icon: ReceiptText },
        { label: 'Staff & Nurse Directory', href: '/admin/staff', icon: Users },
        { label: 'Patients & Bystanders', href: '/admin/patients', icon: HeartHandshake },
        {
            label: 'Website Leads / Inquiries',
            href: '/admin/inquiries',
            icon: Inbox,
            count: sidebarCounts?.newInquiries,
            countTone: 'bg-rose-500 text-white',
        },
        { label: 'Audit Logs', href: '/admin/audit-logs', icon: History },
        { label: 'User Guide (Help)', href: '/admin/guide', icon: BookOpen },
    ];

    return (
        <div className="min-h-screen bg-slate-50/80 flex font-sans text-slate-800 print:block print:min-h-0 print:bg-white">
            {sidebarOpen && (
                <div
                    onClick={() => setSidebarOpen(false)}
                    className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden backdrop-blur-sm print:hidden"
                />
            )}

            {/* SIDEBAR */}
            <aside
                className={cn(
                    'fixed inset-y-0 left-0 z-50 w-72 bg-slate-950 text-white flex flex-col justify-between transition-transform duration-300 ease-in-out lg:translate-x-0 print:hidden border-r border-slate-800/80',
                    sidebarOpen ? 'translate-x-0' : '-translate-x-full'
                )}
            >
                <div className="overflow-y-auto">
                    {/* LOGO */}
                    <div className="h-20 flex items-center justify-between px-6 border-b border-slate-800/80">
                        <Link href="/dashboard" className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/25">
                                <ShieldCheck className="w-6 h-6" />
                            </div>
                            <div>
                                <span className="text-base font-black tracking-tight text-white block leading-tight">
                                    KARUTHAL <span className="text-rose-500">CARE</span>
                                </span>
                                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest block">
                                    Admin Operations
                                </span>
                            </div>
                        </Link>
                        <button
                            onClick={() => setSidebarOpen(false)}
                            className="lg:hidden text-slate-400 hover:text-white"
                            aria-label="Close sidebar"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* AGENCY INFO CARD */}
                    <div className="px-4 py-3 mx-4 mt-4 rounded-xl bg-slate-900 border border-slate-800">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Office Helpline</p>
                        <a
                            href="tel:9747406384"
                            className="text-sm font-extrabold text-cyan-400 hover:text-cyan-300 flex items-center mt-0.5"
                        >
                            <Phone className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
                            9747406384
                        </a>
                        <p className="text-[11px] text-slate-400 mt-0.5">Kalamassery Medical College, EKM</p>
                    </div>

                    {/* NAV LINKS */}
                    <nav className="px-3.5 py-5 space-y-1">
                        <p className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                            Navigation
                        </p>
                        {navItems.map((item) => {
                            const IconComponent = item.icon;
                            const isActive =
                                currentUrl === item.href ||
                                (item.href === '/dashboard' && currentUrl === '/admin') ||
                                (item.href !== '/dashboard' && currentUrl.startsWith(item.href));
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setSidebarOpen(false)}
                                    className={cn(
                                        'flex items-center justify-between px-3.5 py-3 lg:py-2.5 rounded-xl text-sm font-medium transition-all',
                                        isActive
                                            ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25 font-semibold'
                                            : 'text-slate-300 hover:text-white hover:bg-slate-900'
                                    )}
                                >
                                    <div className="flex items-center space-x-3">
                                        <IconComponent className={cn('w-4 h-4', isActive ? 'text-white' : 'text-slate-400')} />
                                        <span>{item.label}</span>
                                    </div>
                                    {typeof item.count === 'number' && item.count > 0 && (
                                        <span
                                            className={cn(
                                                'text-[10px] font-bold px-2 py-0.5 rounded-full',
                                                isActive ? 'bg-white/20 text-white' : item.countTone
                                            )}
                                        >
                                            {item.count}
                                        </span>
                                    )}
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                {/* BOTTOM ACTIONS */}
                <div className="p-4 border-t border-slate-800/80 space-y-2 bg-slate-950">
                    <Link
                        href="/"
                        target="_blank"
                        className="flex items-center justify-between w-full px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 transition-colors"
                    >
                        <span className="flex items-center">
                            <Globe className="w-4 h-4 mr-2 text-cyan-400" /> Public Website
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                    </Link>

                    <div className="pt-2 flex items-center justify-between text-xs text-slate-400 px-2">
                        <div className="truncate pr-2">
                            <p className="font-bold text-white truncate">{auth?.user?.name || 'Administrator'}</p>
                            <p className="text-[11px] text-slate-400 truncate">{auth?.user?.email}</p>
                        </div>
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            className="p-2 rounded-lg hover:bg-rose-500/20 hover:text-rose-400 text-slate-400 transition-colors"
                            title="Sign Out"
                        >
                            <LogOut className="w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </aside>

            {/* MAIN CONTENT AREA */}
            <div className="flex-1 lg:pl-72 print:pl-0 print:block flex flex-col min-h-screen print:min-h-0 min-w-0">
                {/* TOP HEADER */}
                <header className="h-14 sm:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3 sm:px-8 flex items-center justify-between gap-2 sticky top-0 z-30 print:hidden">
                    <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
                        <button
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 hover:bg-slate-100 active:bg-slate-200 shrink-0"
                            aria-label="Open menu"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                        <div className="min-w-0">
                            <h1 className="text-base sm:text-xl font-bold text-slate-900 truncate">{title}</h1>
                            {subtitle && <p className="text-xs text-slate-500 hidden sm:block truncate">{subtitle}</p>}
                        </div>
                    </div>

                    <div className="flex items-center space-x-1.5 sm:space-x-3 shrink-0">
                        {headerActions}
                        {openNewBookingModal && (
                            <Button onClick={openNewBookingModal} size="sm" className="shadow-sm px-2.5 sm:px-3">
                                <PlusCircle className="w-4 h-4 shrink-0" />
                                <span className="sm:hidden">New</span>
                                <span className="hidden sm:inline">New Duty Booking</span>
                            </Button>
                        )}
                        <Link
                            href="/admin/guide"
                            className="hidden md:inline-flex items-center text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors"
                        >
                            <BookOpen className="w-3.5 h-3.5 mr-1.5 text-blue-600" /> Guide
                        </Link>
                    </div>
                </header>

                {/* FLASH NOTIFICATIONS */}
                {!dismissedFlash && flash?.success && (
                    <div className="mx-4 sm:mx-8 mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold flex items-center justify-between shadow-sm print:hidden">
                        <div className="flex items-center space-x-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>{flash.success}</span>
                        </div>
                        <button
                            onClick={() => setDismissedFlash(true)}
                            className="text-emerald-600 hover:text-emerald-900 p-1"
                            aria-label="Dismiss"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                )}

                {!dismissedFlash && flash?.error && (
                    <div className="mx-4 sm:mx-8 mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm font-semibold flex items-center justify-between shadow-sm print:hidden">
                        <div className="flex items-center space-x-2">
                            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                            <span>{flash.error}</span>
                        </div>
                        <button
                            onClick={() => setDismissedFlash(true)}
                            className="text-rose-600 hover:text-rose-900 p-1"
                            aria-label="Dismiss"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                )}

                {/* PAGE BODY */}
                <main className="flex-1 p-3 sm:p-8 pb-24 lg:pb-8 print:p-0">{children}</main>

                {/* MOBILE BOTTOM QUICK NAVIGATION */}
                <nav
                    aria-label="Mobile navigation"
                    className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_-6px_rgba(15,23,42,0.12)] print:hidden"
                >
                    <div className="grid grid-cols-5 gap-1 px-1.5 py-1.5">
                        {[
                            { label: 'Home', href: '/dashboard', icon: LayoutDashboard },
                            { label: 'Ledger', href: '/admin/ledger', icon: ClipboardList, count: sidebarCounts?.activeBookings },
                            { label: 'Cashbook', href: '/admin/accounting', icon: ReceiptText },
                            { label: 'Staff', href: '/admin/staff', icon: Users },
                            { label: 'Leads', href: '/admin/inquiries', icon: Inbox, count: sidebarCounts?.newInquiries },
                        ].map((tab) => {
                            const Icon = tab.icon;
                            const active =
                                currentUrl === tab.href ||
                                (tab.href === '/dashboard' && currentUrl === '/admin') ||
                                (tab.href !== '/dashboard' && currentUrl.startsWith(tab.href));
                            return (
                                <Link
                                    key={tab.href}
                                    href={tab.href}
                                    className={cn(
                                        'relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-[10px] font-bold transition-colors',
                                        active
                                            ? 'text-blue-600 bg-blue-50/90'
                                            : 'text-slate-500 hover:text-slate-900 active:bg-slate-100'
                                    )}
                                >
                                    <Icon className="w-4 h-4 mb-0.5 shrink-0" />
                                    <span className="truncate max-w-full">{tab.label}</span>
                                    {typeof tab.count === 'number' && tab.count > 0 && (
                                        <span className="absolute top-1 right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center">
                                            {tab.count > 99 ? '99+' : tab.count}
                                        </span>
                                    )}
                                </Link>
                            );
                        })}
                    </div>
                </nav>
            </div>
        </div>
    );
}
