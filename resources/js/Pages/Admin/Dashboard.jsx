import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
    Activity,
    Users,
    TrendingUp,
    AlertCircle,
    Phone,
    ArrowUpRight,
    ClipboardList,
    ReceiptText,
    Hospital,
    Home,
    HeartHandshake,
    Inbox,
    CheckCircle2,
    BookOpen,
    BarChart3,
    Wallet,
    ArrowDownLeft,
    Landmark,
} from 'lucide-react';

const SERVICE_LABELS = {
    hospital_duty: { label: 'Hospital Duty', color: 'bg-blue-600' },
    home_care: { label: 'Home Care (28d)', color: 'bg-amber-500' },
    delivery_care: { label: 'Delivery & Postnatal', color: 'bg-rose-500' },
    ambulance: { label: 'Ambulance Transfer', color: 'bg-emerald-600' },
};

export default function Dashboard({
    metrics,
    monthly_trends = [],
    type_distribution = [],
    payment_methods = [],
    active_duties = [],
    pending_alerts = [],
    recent_bookings = [],
    recent_inquiries = [],
}) {
    const [hoveredMonth, setHoveredMonth] = useState(null);
    const [chartMetric, setChartMetric] = useState('office_revenue'); // 'office_revenue' | 'customer_billed' | 'bookings_count'

    const maxChartValue = Math.max(
        1,
        ...monthly_trends.map((m) => Number(m[chartMetric] || 0))
    );
    const totalServicesCount = Math.max(1, type_distribution.reduce((sum, item) => sum + item.count, 0));
    const totalPaymentsAmount = Math.max(1, payment_methods.reduce((sum, item) => sum + item.total_amount, 0));

    return (
        <AdminLayout
            title="Executive Dashboard"
            subtitle="Karuthal Care Home Nurse Service — Operations, Duty Roster & Accounting Overview"
        >
            <Head title="Admin Dashboard - Karuthal Care" />

            {/* PRINT-ONLY HEADER */}
            <div className="hidden print:block mb-5 border-b-2 border-slate-900 pb-3">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-black text-slate-900">KARUTHAL CARE HOME NURSE SERVICE</h2>
                        <p className="text-xs text-slate-600">Near Kalamassery Medical College, Ernakulam &bull; Ph: 9747406384</p>
                    </div>
                    <div className="text-right text-xs">
                        <p className="font-bold uppercase tracking-wider text-slate-800">Executive Summary Report</p>
                        <p className="text-slate-500">Printed on {new Date().toLocaleDateString('en-IN')}</p>
                    </div>
                </div>
            </div>

            {/* HERO ACTION HEADER */}
            <div className="mb-5 sm:mb-6 rounded-2xl bg-gradient-to-r from-[#0F3D2A] via-[#155239] to-slate-900 p-4 sm:p-6 text-white shadow-lg border border-emerald-900/60 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 print:hidden">
                <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-0.5 text-[11px] font-semibold text-emerald-200">
                        <span className="h-2 w-2 rounded-full bg-[#E6B45C] animate-pulse shrink-0" />
                        <span className="truncate">Live Operations Desk &bull; Kalamassery</span>
                    </div>
                    <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight leading-snug">
                        Karuthal Care Operations &amp; Accounting Center
                    </h2>
                    <p className="text-xs sm:text-sm text-emerald-100/80 max-w-2xl">
                        Track active hospital bystanders, 28-day home nursing packages, nurse shift handovers, and real-time Cash &amp; GPay balances.
                    </p>
                </div>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5">
                    <Link href="/admin/ledger" className="col-span-2 sm:col-span-1">
                        <Button className="w-full sm:w-auto bg-[#E6B45C] hover:bg-[#d9a448] text-slate-950 font-bold shadow-md">
                            <ClipboardList className="w-4 h-4" />
                            Open Duty Ledger
                        </Button>
                    </Link>
                    <Link href="/admin/accounting">
                        <Button variant="outline" className="w-full sm:w-auto bg-white/10 border-white/25 text-white hover:bg-white/20 hover:text-white">
                            <ReceiptText className="w-4 h-4" />
                            Cashbook
                        </Button>
                    </Link>
                    <Link href="/admin/guide">
                        <Button variant="outline" className="w-full sm:w-auto bg-white/10 border-white/25 text-white hover:bg-white/20 hover:text-white">
                            <BookOpen className="w-4 h-4" />
                            User Guide
                        </Button>
                    </Link>
                </div>
            </div>

            {/* PRIMARY KPI GRID */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-5 print:grid-cols-4">
                <Card className="hover:shadow-md transition-shadow print:shadow-none print:border-slate-300">
                    <CardContent className="p-3.5 sm:p-5">
                        <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider leading-tight">Active Cases</span>
                            <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 print:hidden">
                                <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </div>
                        </div>
                        <div className="mt-2 sm:mt-3 flex flex-wrap items-baseline justify-between gap-1">
                            <span className="text-2xl sm:text-3xl font-black text-slate-900">{metrics.active_bookings}</span>
                            <Badge variant="default" className="text-[10px]">{metrics.total_bookings} total</Badge>
                        </div>
                        <div className="mt-2.5 sm:mt-3 pt-2.5 sm:pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] sm:text-xs gap-1">
                            <span className="text-slate-500 truncate">{metrics.active_shifts} shifts</span>
                            <Link href="/admin/ledger?status=active" className="font-bold text-blue-600 hover:underline flex items-center shrink-0 print:hidden">
                                View <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
                            </Link>
                        </div>
                    </CardContent>
                </Card>

                <Card className="hover:shadow-md transition-shadow print:shadow-none print:border-slate-300">
                    <CardContent className="p-3.5 sm:p-5">
                        <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider leading-tight">Agency Revenue</span>
                            <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 print:hidden">
                                <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </div>
                        </div>
                        <div className="mt-2 sm:mt-3 flex flex-wrap items-baseline justify-between gap-1">
                            <span className="text-xl sm:text-3xl font-black text-emerald-700">{formatCurrency(metrics.total_office_revenue)}</span>
                            <Badge variant="success" className="text-[10px] hidden sm:inline-flex">Office Fee</Badge>
                        </div>
                        <div className="mt-2.5 sm:mt-3 pt-2.5 sm:pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] sm:text-xs gap-1">
                            <span className="text-slate-500 truncate">Coll: {metrics.collection_rate}%</span>
                            <Link href="/admin/accounting" className="font-bold text-emerald-700 hover:underline flex items-center shrink-0 print:hidden">
                                Cash <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
                            </Link>
                        </div>
                    </CardContent>
                </Card>

                <Card className="hover:shadow-md transition-shadow print:shadow-none print:border-slate-300">
                    <CardContent className="p-3.5 sm:p-5">
                        <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider leading-tight">Customer Due</span>
                            <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 print:hidden">
                                <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </div>
                        </div>
                        <div className="mt-2 sm:mt-3 flex flex-wrap items-baseline justify-between gap-1">
                            <span className="text-xl sm:text-3xl font-black text-amber-600">{formatCurrency(metrics.pending_customer_receivables)}</span>
                            <Badge variant="warning" className="text-[10px] hidden sm:inline-flex">Receivable</Badge>
                        </div>
                        <div className="mt-2.5 sm:mt-3 pt-2.5 sm:pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] sm:text-xs gap-1">
                            <span className="text-slate-500 truncate">Paid: {formatCurrency(metrics.total_customer_paid)}</span>
                            <Link href="/admin/ledger" className="font-bold text-amber-700 hover:underline flex items-center shrink-0 print:hidden">
                                Collect <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
                            </Link>
                        </div>
                    </CardContent>
                </Card>

                <Card className="hover:shadow-md transition-shadow print:shadow-none print:border-slate-300">
                    <CardContent className="p-3.5 sm:p-5">
                        <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider leading-tight">Staff Salary Due</span>
                            <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 print:hidden">
                                <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </div>
                        </div>
                        <div className="mt-2 sm:mt-3 flex flex-wrap items-baseline justify-between gap-1">
                            <span className="text-xl sm:text-3xl font-black text-purple-700">{formatCurrency(metrics.pending_staff_payables)}</span>
                            <Badge variant="purple" className="text-[10px] hidden sm:inline-flex">Payable</Badge>
                        </div>
                        <div className="mt-2.5 sm:mt-3 pt-2.5 sm:pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] sm:text-xs gap-1">
                            <span className="text-slate-500 truncate">Paid: {formatCurrency(metrics.total_staff_paid)}</span>
                            <Link href="/admin/staff" className="font-bold text-purple-700 hover:underline flex items-center shrink-0 print:hidden">
                                Staff <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
                            </Link>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* SECONDARY QUICK STATS STRIP */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6 print:hidden">
                <Link href="/admin/staff" className="bg-white rounded-xl border border-slate-200/80 p-3.5 flex items-center justify-between hover:border-emerald-400 transition-colors">
                    <div className="flex items-center space-x-3">
                        <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600"><Users className="w-4 h-4" /></div>
                        <div>
                            <p className="text-[11px] font-semibold text-slate-500">Registered Nurses</p>
                            <p className="text-base font-extrabold text-slate-900">{metrics.active_staff} / {metrics.total_staff}</p>
                        </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400" />
                </Link>

                <Link href="/admin/patients" className="bg-white rounded-xl border border-slate-200/80 p-3.5 flex items-center justify-between hover:border-emerald-400 transition-colors">
                    <div className="flex items-center space-x-3">
                        <div className="p-2 rounded-lg bg-rose-50 text-rose-600"><HeartHandshake className="w-4 h-4" /></div>
                        <div>
                            <p className="text-[11px] font-semibold text-slate-500">Total Patients</p>
                            <p className="text-base font-extrabold text-slate-900">{metrics.total_patients}</p>
                        </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400" />
                </Link>

                <Link href="/admin/inquiries?status=new" className="bg-white rounded-xl border border-slate-200/80 p-3.5 flex items-center justify-between hover:border-rose-300 transition-colors">
                    <div className="flex items-center space-x-3">
                        <div className="p-2 rounded-lg bg-amber-50 text-amber-600"><Inbox className="w-4 h-4" /></div>
                        <div>
                            <p className="text-[11px] font-semibold text-slate-500">New Website Leads</p>
                            <p className="text-base font-extrabold text-slate-900">{metrics.new_inquiries} pending</p>
                        </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400" />
                </Link>

                <Link href="/admin/ledger?status=completed" className="bg-white rounded-xl border border-slate-200/80 p-3.5 flex items-center justify-between hover:border-emerald-400 transition-colors">
                    <div className="flex items-center space-x-3">
                        <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600"><CheckCircle2 className="w-4 h-4" /></div>
                        <div>
                            <p className="text-[11px] font-semibold text-slate-500">Completed Cases</p>
                            <p className="text-base font-extrabold text-slate-900">{metrics.completed_bookings}</p>
                        </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400" />
                </Link>
            </div>

            {/* ANALYTICS ROW: INTERACTIVE MONTHLY TREND + CASHBOOK & CARE BREAKDOWN */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
                <Card className="lg:col-span-8 print:shadow-none print:border-slate-300">
                    <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 p-4 sm:p-5">
                        <div>
                            <CardTitle className="flex items-center gap-2">
                                <BarChart3 className="w-4 h-4 text-[#176042]" />
                                Monthly Performance Overview
                            </CardTitle>
                            <CardDescription>Tap or hover any month bar to inspect details</CardDescription>
                        </div>
                        <div className="grid grid-cols-3 sm:flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-bold print:hidden">
                            {[
                                { key: 'office_revenue', label: 'Office Fee' },
                                { key: 'customer_billed', label: 'Billed' },
                                { key: 'bookings_count', label: 'Duties' },
                            ].map((opt) => (
                                <button
                                    key={opt.key}
                                    type="button"
                                    onClick={() => setChartMetric(opt.key)}
                                    className={`px-2.5 py-1.5 sm:py-1 rounded-lg transition-all ${
                                        chartMetric === opt.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </CardHeader>
                    <CardContent className="pt-2 p-4 sm:p-5 sm:pt-3">
                        <div
                            className={`mb-3 min-h-[38px] flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl border text-xs transition-colors duration-150 ${
                                hoveredMonth
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                                    : 'bg-slate-50 border-slate-200/70 text-slate-500'
                            }`}
                        >
                            {hoveredMonth ? (
                                <>
                                    <span className="font-bold text-emerald-950">{hoveredMonth.label} Summary</span>
                                    <div className="flex flex-wrap items-center gap-3 sm:gap-4 font-semibold text-emerald-800">
                                        <span>Office: {formatCurrency(hoveredMonth.office_revenue)}</span>
                                        <span>Billed: {formatCurrency(hoveredMonth.customer_billed)}</span>
                                        <span>Cases: {hoveredMonth.bookings_count}</span>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <span className="font-semibold text-slate-600">Monthly Summary</span>
                                    <span className="text-[11px] text-slate-500">Hover or tap any month bar</span>
                                </>
                            )}
                        </div>
                        {monthly_trends.length === 0 ? (
                            <p className="py-12 text-center text-xs text-slate-400">No monthly data available yet.</p>
                        ) : (
                            <div className="overflow-x-auto pb-1">
                                <div className="h-52 min-w-[440px] flex items-end gap-2 sm:gap-3 pt-4 border-b border-slate-100 pb-2">
                                    {monthly_trends.map((m) => {
                                        const val = Number(m[chartMetric] || 0);
                                        const pct = Math.max(12, Math.round((val / maxChartValue) * 100));
                                        const displayVal = chartMetric === 'bookings_count' ? `${val}` : formatCurrency(val);
                                        const isSelected = hoveredMonth?.month_key === m.month_key;

                                        return (
                                            <button
                                                type="button"
                                                key={m.month_key}
                                                onMouseEnter={() => setHoveredMonth(m)}
                                                onMouseLeave={() => setHoveredMonth(null)}
                                                onClick={() => setHoveredMonth(isSelected ? null : m)}
                                                className="flex-1 min-w-[44px] flex flex-col items-center justify-end h-full group cursor-pointer focus:outline-none"
                                            >
                                                <span className={`text-[10px] font-bold mb-1 whitespace-nowrap ${isSelected ? 'text-[#176042]' : 'text-slate-500 group-hover:text-[#176042]'}`}>
                                                    {displayVal}
                                                </span>
                                                <div className="w-full max-w-[42px] flex-1 flex items-end justify-center">
                                                    <div
                                                        style={{ height: `${pct}%` }}
                                                        className={`w-full rounded-t-lg transition-colors duration-150 shadow-sm ${
                                                            isSelected
                                                                ? 'bg-gradient-to-t from-[#114B33] to-teal-400'
                                                                : 'bg-gradient-to-t from-[#176042] to-emerald-400 group-hover:from-[#114B33] group-hover:to-teal-400'
                                                        }`}
                                                    />
                                                </div>
                                                <span className="text-[11px] font-bold text-slate-700 mt-2">{m.label}</span>
                                                <span className="text-[10px] text-slate-400">{m.bookings_count} duty</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* RIGHT COLUMN: CASHBOOK PULSE + CARE BREAKDOWN */}
                <div className="lg:col-span-4 space-y-6">
                    <Card className="print:shadow-none print:border-slate-300">
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2">
                                <Landmark className="w-4 h-4 text-emerald-700" />
                                Cashbook Pulse &amp; Payment Modes
                            </CardTitle>
                            <CardDescription>Total journal inflows vs payouts</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="grid grid-cols-3 gap-2 text-center">
                                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-100">
                                    <span className="text-[10px] font-bold text-emerald-700 uppercase block">Inflow</span>
                                    <span className="text-xs font-black text-emerald-900">{formatCurrency(metrics.cashbook_inflow)}</span>
                                </div>
                                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-100">
                                    <span className="text-[10px] font-bold text-rose-700 uppercase block">Outflow</span>
                                    <span className="text-xs font-black text-rose-900">{formatCurrency(metrics.cashbook_outflow)}</span>
                                </div>
                                <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-100">
                                    <span className="text-[10px] font-bold text-blue-700 uppercase block">Net</span>
                                    <span className="text-xs font-black text-blue-900">{formatCurrency(metrics.cashbook_net)}</span>
                                </div>
                            </div>

                            {payment_methods.length > 0 && (
                                <div className="space-y-2 pt-2 border-t border-slate-100">
                                    {payment_methods.map((pm) => {
                                        const pct = Math.round((pm.total_amount / totalPaymentsAmount) * 100);
                                        return (
                                            <div key={pm.method} className="flex items-center justify-between text-xs">
                                                <span className="font-semibold text-slate-600">
                                                    {pm.method} <span className="text-[10px] text-slate-400">({pm.tx_count} tx)</span>
                                                </span>
                                                <span className="font-bold text-slate-900">
                                                    {formatCurrency(pm.total_amount)} <span className="text-[10px] text-slate-400">({pct}%)</span>
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="print:shadow-none print:border-slate-300">
                        <CardHeader className="pb-3">
                            <CardTitle>Care Type Breakdown</CardTitle>
                            <CardDescription>Hospital duties vs Home care</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {type_distribution.map((item) => {
                                const meta = SERVICE_LABELS[item.service_type] || {
                                    label: item.service_type,
                                    color: 'bg-slate-600',
                                };
                                const pct = Math.round((item.count / totalServicesCount) * 100);
                                return (
                                    <div key={item.service_type} className="space-y-1">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-semibold text-slate-700">{meta.label}</span>
                                            <span className="font-bold text-slate-900">{item.count} ({pct}%)</span>
                                        </div>
                                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                                            <div style={{ width: `${pct}%` }} className={`h-full rounded-full ${meta.color}`} />
                                        </div>
                                    </div>
                                );
                            })}
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* ACTIVE DUTIES + PENDING FINANCIAL BALANCES */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 mb-6">
                <Card className="lg:col-span-6 print:shadow-none print:border-slate-300">
                    <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 sm:p-5">
                        <div>
                            <CardTitle>Active Duties On Floor</CardTitle>
                            <CardDescription>Ongoing patient assignments requiring monitoring</CardDescription>
                        </div>
                        <Link href="/admin/ledger?status=active" className="text-xs font-bold text-blue-600 hover:underline shrink-0 print:hidden">
                            Manage All &rarr;
                        </Link>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-5 pt-0">
                        {active_duties.length === 0 ? (
                            <p className="text-xs text-slate-400 py-6 text-center">No active duties currently.</p>
                        ) : (
                            <div className="space-y-2.5">
                                {active_duties.map((b) => {
                                    const shift = b.shifts?.[b.shifts.length - 1];
                                    return (
                                        <div key={b.id} className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    {b.service_type === 'home_care' ? (
                                                        <Home className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                                    ) : (
                                                        <Hospital className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                                    )}
                                                    <span className="font-bold text-sm text-slate-900 truncate">{b.patient?.name}</span>
                                                    <Badge variant="success">Active</Badge>
                                                </div>
                                                <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                                                    {b.location_name} {b.ward ? `• ${b.ward}` : ''} &bull; Started {formatDate(b.duty_start_date)}
                                                </p>
                                            </div>
                                            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200/70 shrink-0 gap-2">
                                                <p className="text-xs font-bold text-slate-900">{shift?.staff?.name || 'Unassigned'}</p>
                                                {shift?.staff?.phone ? (
                                                    <a href={`tel:${shift.staff.phone}`} className="inline-flex items-center gap-1 text-xs sm:text-[11px] font-bold text-blue-600 hover:underline bg-blue-50 sm:bg-transparent px-2.5 py-1 sm:p-0 rounded-lg">
                                                        <Phone className="w-3 h-3 sm:hidden" />
                                                        {shift.staff.phone}
                                                    </a>
                                                ) : (
                                                    <span className="text-[11px] text-slate-400">-</span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card className="lg:col-span-6 print:shadow-none print:border-slate-300">
                    <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 sm:p-5">
                        <div>
                            <CardTitle className="flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                                Pending Balances (Receivable &amp; Payable)
                            </CardTitle>
                            <CardDescription>Cases with remaining customer collection or staff salary due</CardDescription>
                        </div>
                        <Link href="/admin/ledger" className="text-xs font-bold text-blue-600 hover:underline shrink-0 print:hidden">
                            Settle in Ledger &rarr;
                        </Link>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-5 pt-0">
                        {pending_alerts.length === 0 ? (
                            <div className="py-6 text-center text-xs text-emerald-700 font-semibold">
                                All customer and staff accounts are fully settled!
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {pending_alerts.map((a) => (
                                    <div key={a.id} className="p-3 rounded-xl border border-amber-200/70 bg-amber-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
                                        <div className="min-w-0">
                                            <p className="text-xs font-bold text-slate-900">
                                                {a.patient_name} <span className="font-mono text-slate-500">({a.booking_code})</span>
                                            </p>
                                            <p className="text-[11px] text-slate-500 mt-0.5">
                                                {a.location_name}{' '}
                                                {a.phone && (
                                                    <a href={`tel:${a.phone}`} className="text-blue-600 font-semibold hover:underline inline-flex items-center">
                                                        &bull; {a.phone}
                                                    </a>
                                                )}
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                            {a.customer_due > 0 && (
                                                <Badge variant="warning">Cust Due {formatCurrency(a.customer_due)}</Badge>
                                            )}
                                            {a.staff_due > 0 && (
                                                <Badge variant="purple">Staff Due {formatCurrency(a.staff_due)}</Badge>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* RECENT BOOKINGS + RECENT INQUIRIES */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
                <Card className="lg:col-span-8 overflow-hidden print:overflow-visible print:shadow-none print:border-slate-300">
                    <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 p-4 sm:p-5">
                        <div>
                            <CardTitle>Recent Duty Assignments</CardTitle>
                            <CardDescription>Latest patient bookings across hospitals and homes</CardDescription>
                        </div>
                        <Link href="/admin/ledger" className="text-xs font-bold text-blue-600 hover:underline flex items-center shrink-0 print:hidden">
                            View Full Register <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
                        </Link>
                    </CardHeader>

                    {/* Mobile Recent Duty Cards */}
                    <div className="md:hidden divide-y divide-slate-100 print:hidden">
                        {recent_bookings.map((b) => {
                            const latestShift = b.shifts?.[b.shifts.length - 1];
                            return (
                                <div key={`m-${b.id}`} className="p-3.5 space-y-2">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="font-bold text-sm text-slate-900 truncate">{b.patient?.name}</p>
                                            <p className="text-[11px] text-slate-500">
                                                <span className="font-mono font-bold text-blue-700">{b.booking_code}</span> &bull; {formatDate(b.duty_start_date)}
                                            </p>
                                        </div>
                                        <Badge variant={b.status === 'active' ? 'default' : b.status === 'completed' ? 'success' : 'destructive'}>
                                            {b.status}
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-slate-600">
                                        {b.location_name} {b.ward ? `(${b.ward})` : ''}
                                    </p>
                                    <div className="flex items-center justify-between pt-1 text-xs">
                                        <span className="text-slate-600">
                                            Nurse: <strong className="text-slate-900">{latestShift?.staff?.name || 'Unassigned'}</strong>
                                        </span>
                                        <span className="font-black text-emerald-700">
                                            Fee {formatCurrency(b.billing?.office_charge || 0)}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Desktop & Print Table */}
                    <div className="hidden md:block overflow-x-auto print:block print:overflow-visible">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200">
                                <tr>
                                    <th className="py-3 px-4">Case / Date</th>
                                    <th className="py-3 px-4">Patient &amp; Location</th>
                                    <th className="py-3 px-4">Current Staff</th>
                                    <th className="py-3 px-4 text-right">Office Fee</th>
                                    <th className="py-3 px-4">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {recent_bookings.map((b) => {
                                    const latestShift = b.shifts?.[b.shifts.length - 1];
                                    return (
                                        <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                                            <td className="py-3 px-4">
                                                <span className="font-mono font-bold text-blue-700 block">{b.booking_code}</span>
                                                <span className="text-[11px] text-slate-500">{formatDate(b.duty_start_date)}</span>
                                            </td>
                                            <td className="py-3 px-4">
                                                <p className="font-bold text-slate-900">{b.patient?.name}</p>
                                                <p className="text-[11px] text-slate-500">{b.location_name} {b.ward ? `(${b.ward})` : ''}</p>
                                            </td>
                                            <td className="py-3 px-4">
                                                {latestShift?.staff ? (
                                                    <div>
                                                        <p className="font-semibold text-slate-800">{latestShift.staff.name}</p>
                                                        <p className="text-[11px] text-slate-500">{latestShift.staff.district || 'Nurse'}</p>
                                                    </div>
                                                ) : (
                                                    <span className="text-slate-400 italic">Unassigned</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-right font-bold text-emerald-700">
                                                {formatCurrency(b.billing?.office_charge || 0)}
                                            </td>
                                            <td className="py-3 px-4">
                                                <Badge variant={b.status === 'active' ? 'default' : b.status === 'completed' ? 'success' : 'destructive'}>
                                                    {b.status}
                                                </Badge>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </Card>

                <Card className="lg:col-span-4 flex flex-col justify-between overflow-hidden print:hidden">
                    <div>
                        <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100">
                            <div>
                                <CardTitle>Website Leads</CardTitle>
                                <CardDescription>Public care requests</CardDescription>
                            </div>
                            <Badge variant={metrics.new_inquiries > 0 ? 'destructive' : 'secondary'}>
                                {metrics.new_inquiries} New
                            </Badge>
                        </CardHeader>

                        <div className="divide-y divide-slate-100 p-2">
                            {recent_inquiries.length === 0 ? (
                                <p className="p-6 text-xs text-slate-400 text-center">No inquiries yet</p>
                            ) : (
                                recent_inquiries.map((inq) => (
                                    <div key={inq.id} className="p-3 hover:bg-slate-50 rounded-xl transition-colors space-y-1">
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-slate-900 text-xs">{inq.name}</span>
                                            <Badge variant={inq.status === 'new' ? 'destructive' : inq.status === 'converted' ? 'success' : 'secondary'}>
                                                {inq.status}
                                            </Badge>
                                        </div>
                                        <a href={`tel:${inq.phone}`} className="text-xs font-semibold text-blue-600 hover:underline flex items-center">
                                            <Phone className="w-3 h-3 mr-1" /> {inq.phone}
                                        </a>
                                        <p className="text-[11px] text-slate-600 line-clamp-1">
                                            <strong>{inq.service_needed}</strong> &bull; {inq.location}
                                        </p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="p-3.5 bg-slate-50 border-t border-slate-100 text-center">
                        <Link href="/admin/inquiries" className="text-xs font-bold text-blue-600 hover:text-blue-800">
                            Open Inquiries &amp; Convert Leads &rarr;
                        </Link>
                    </div>
                </Card>
            </div>
        </AdminLayout>
    );
}
