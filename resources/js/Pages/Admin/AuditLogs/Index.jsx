import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Card, CardContent } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Input, Select } from '@/Components/ui/input';
import {
    History,
    Search,
    CalendarClock,
    ClipboardList,
    CreditCard,
    ChevronLeft,
    ChevronRight,
    User,
} from 'lucide-react';

function formatTimestamp(isoString) {
    if (!isoString) return '-';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatFieldName(key) {
    return String(key)
        .replaceAll('_', ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function getActionBadgeVariant(action) {
    if (action.includes('deleted')) return 'destructive';
    if (action.includes('created') || action.includes('converted') || action.includes('added')) return 'success';
    if (action.includes('recorded')) return 'warning';
    return 'secondary';
}

function renderDiffRows(log) {
    const oldVals = log.old_values || {};
    const newVals = log.new_values || {};
    const keys = Array.from(new Set([...Object.keys(oldVals), ...Object.keys(newVals)]));

    if (keys.length === 0) return null;

    return (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
            {keys.map((key) => {
                const hasOld = Object.prototype.hasOwnProperty.call(oldVals, key);
                const hasNew = Object.prototype.hasOwnProperty.call(newVals, key);
                const oldText = oldVals[key] === null || oldVals[key] === undefined ? 'empty' : String(oldVals[key]);
                const newText = newVals[key] === null || newVals[key] === undefined ? 'empty' : String(newVals[key]);

                return (
                    <span
                        key={key}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] text-slate-700"
                    >
                        <strong className="font-semibold text-slate-800">{formatFieldName(key)}:</strong>
                        {hasOld && hasNew ? (
                            <span>
                                <span className="line-through text-slate-400 mr-1">{oldText}</span>
                                <span className="font-bold text-slate-900">&rarr; {newText}</span>
                            </span>
                        ) : hasNew ? (
                            <span className="font-bold text-emerald-700">{newText}</span>
                        ) : (
                            <span className="line-through text-rose-700">{oldText}</span>
                        )}
                    </span>
                );
            })}
        </div>
    );
}

export default function AuditLogsIndex({ logs, monthOptions = [], filters = {}, summary = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedMonth, setSelectedMonth] = useState(filters.month || 'all');
    const [selectedModule, setSelectedModule] = useState(filters.module || 'all');

    const months = [{ key: 'all', label: 'All Dates' }, ...monthOptions];

    const applyFilters = (newMonth, newModule, newSearch) => {
        router.get(
            '/admin/audit-logs',
            {
                month: newMonth !== undefined ? newMonth : selectedMonth,
                module: newModule !== undefined ? newModule : selectedModule,
                search: newSearch !== undefined ? newSearch : search,
            },
            { preserveState: true }
        );
    };

    const entries = logs?.data || [];

    return (
        <AdminLayout
            title="Audit Logs & Activity Trail"
            subtitle="Track every booking, shift handover, payment, patient, staff, and inquiry change"
        >
            <Head title="Audit Logs - Karuthal Care" />

            {/* SUMMARY CARDS */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-5 sm:mb-6">
                <Card>
                    <CardContent className="p-3.5 sm:p-4">
                        <div className="flex items-center justify-between text-slate-700 gap-1">
                            <span className="text-[10px] sm:text-xs font-bold uppercase leading-tight">Filtered Events</span>
                            <History className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 shrink-0" />
                        </div>
                        <p className="text-lg sm:text-2xl font-black text-slate-900 mt-1.5 sm:mt-2">{summary.total_events ?? 0}</p>
                        <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">Matching audit entries</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-3.5 sm:p-4">
                        <div className="flex items-center justify-between text-blue-700 gap-1">
                            <span className="text-[10px] sm:text-xs font-bold uppercase leading-tight">Today&apos;s Activity</span>
                            <CalendarClock className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                        </div>
                        <p className="text-lg sm:text-2xl font-black text-slate-900 mt-1.5 sm:mt-2">{summary.today_events ?? 0}</p>
                        <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">Actions recorded today</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-3.5 sm:p-4">
                        <div className="flex items-center justify-between text-emerald-700 gap-1">
                            <span className="text-[10px] sm:text-xs font-bold uppercase leading-tight">Bookings &amp; Shifts</span>
                            <ClipboardList className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                        </div>
                        <p className="text-lg sm:text-2xl font-black text-slate-900 mt-1.5 sm:mt-2">{summary.booking_shift_events ?? 0}</p>
                        <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">Ledger &amp; handover logs</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-3.5 sm:p-4">
                        <div className="flex items-center justify-between text-amber-700 gap-1">
                            <span className="text-[10px] sm:text-xs font-bold uppercase leading-tight">Payments Logged</span>
                            <CreditCard className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                        </div>
                        <p className="text-lg sm:text-2xl font-black text-slate-900 mt-1.5 sm:mt-2">{summary.payment_events ?? 0}</p>
                        <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">Cashbook audit records</p>
                    </CardContent>
                </Card>
            </div>

            {/* MONTH FILTER TABS */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-1.5 sm:p-2 mb-3.5 sm:mb-4 shadow-sm overflow-x-auto">
                <div className="flex space-x-1.5 min-w-max">
                    {months.map((m) => {
                        const isSelected = selectedMonth === m.key;
                        return (
                            <button
                                key={m.key}
                                type="button"
                                onClick={() => {
                                    setSelectedMonth(m.key);
                                    applyFilters(m.key, selectedModule, search);
                                }}
                                className={`px-3.5 py-2 sm:py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                    isSelected
                                        ? 'bg-blue-600 text-white shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                                }`}
                            >
                                {m.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* SEARCH & MODULE FILTER BAR */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/80 mb-4 sm:mb-5 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        applyFilters(selectedMonth, selectedModule, search);
                    }}
                    className="flex items-center gap-2 w-full lg:max-w-md"
                >
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 sm:top-2.5" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search user, booking code, description, IP..."
                            className="pl-9 bg-slate-50 text-sm sm:text-xs"
                        />
                    </div>
                    <Button type="submit" size="sm" variant="secondary" className="shrink-0">
                        Search
                    </Button>
                </form>

                <div className="flex items-center gap-2">
                    <Select
                        value={selectedModule}
                        onChange={(e) => {
                            setSelectedModule(e.target.value);
                            applyFilters(selectedMonth, e.target.value, search);
                        }}
                        className="w-full sm:w-auto text-xs bg-slate-50 font-semibold"
                    >
                        <option value="all">All Modules</option>
                        <option value="booking">Bookings</option>
                        <option value="shift">Duty Shifts</option>
                        <option value="payment">Payments</option>
                        <option value="patient">Patients &amp; Contacts</option>
                        <option value="staff">Staff Directory</option>
                        <option value="inquiry">Website Inquiries</option>
                    </Select>
                </div>
            </div>

            {/* MOBILE AUDIT CARDS */}
            <div className="md:hidden space-y-2.5 mb-4">
                {entries.length === 0 ? (
                    <Card>
                        <CardContent className="py-12 text-center text-sm text-slate-400">
                            No audit log entries match your filter.
                        </CardContent>
                    </Card>
                ) : (
                    entries.map((log) => (
                        <Card key={`mobile-audit-${log.id}`}>
                            <CardContent className="p-3.5 space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="space-y-1 min-w-0">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            <Badge variant={getActionBadgeVariant(log.action)}>
                                                {log.action.replace('.', ' ')}
                                            </Badge>
                                            <span className="text-[10px] font-bold uppercase text-slate-400">{log.module}</span>
                                        </div>
                                        <p className="text-xs font-bold text-slate-900 leading-snug">{log.description}</p>
                                    </div>
                                </div>
                                {log.subject_label && (
                                    <p className="text-[11px] font-mono font-semibold text-slate-600">{log.subject_label}</p>
                                )}
                                {renderDiffRows(log)}
                                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1.5 border-t border-slate-100">
                                    <span className="inline-flex items-center gap-1">
                                        <User className="w-3 h-3 text-slate-400" />
                                        {log.user_name || 'System'}
                                    </span>
                                    <span>{formatTimestamp(log.created_at)}</span>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>

            {/* DESKTOP AUDIT LOG TABLE */}
            <Card className="hidden md:block overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 text-slate-700 uppercase text-[11px] font-bold border-b border-slate-200">
                            <tr>
                                <th className="py-3.5 px-4">Timestamp</th>
                                <th className="py-3.5 px-4">Actor &amp; IP</th>
                                <th className="py-3.5 px-4">Module / Action</th>
                                <th className="py-3.5 px-4">Activity &amp; Field Changes</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {entries.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="py-12 text-center text-slate-400">
                                        No audit log entries match your filter.
                                    </td>
                                </tr>
                            ) : (
                                entries.map((log) => (
                                    <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                                        <td className="py-3.5 px-4 align-top whitespace-nowrap text-slate-600 font-medium">
                                            {formatTimestamp(log.created_at)}
                                        </td>
                                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                                            <span className="font-bold text-slate-900 block">{log.user_name || 'System'}</span>
                                            {log.ip_address && (
                                                <span className="text-[10px] font-mono text-slate-400 block">{log.ip_address}</span>
                                            )}
                                        </td>
                                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                                            <Badge variant={getActionBadgeVariant(log.action)}>
                                                {log.action.replace('.', ' ')}
                                            </Badge>
                                            <span className="block text-[10px] uppercase font-bold text-slate-400 mt-1">
                                                {log.module}
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-4 align-top">
                                            <p className="font-semibold text-slate-900">{log.description}</p>
                                            {log.subject_label && (
                                                <p className="text-[11px] font-mono text-slate-500 mt-0.5">{log.subject_label}</p>
                                            )}
                                            {renderDiffRows(log)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* PAGINATION */}
            {logs?.links && logs.links.length > 3 && (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mt-4">
                    <span className="text-xs text-slate-500 text-center sm:text-left">
                        Showing {logs.from || 0} to {logs.to || 0} of {logs.total} entries
                    </span>
                    <div className="flex flex-wrap justify-center gap-1">
                        {logs.links.map((link, idx) => {
                            if (!link.url) return null;
                            const label = link.label.includes('Previous') ? (
                                <ChevronLeft className="w-4 h-4" />
                            ) : link.label.includes('Next') ? (
                                <ChevronRight className="w-4 h-4" />
                            ) : (
                                link.label
                            );

                            return (
                                <Link
                                    key={idx}
                                    href={link.url}
                                    preserveScroll
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                        link.active
                                            ? 'bg-slate-900 text-white'
                                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                                    }`}
                                >
                                    {label}
                                </Link>
                            );
                        })}
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
