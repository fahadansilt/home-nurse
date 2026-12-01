import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Card, CardContent } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Input, Select } from '@/Components/ui/input';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
    Search,
    ArrowDownLeft,
    ArrowUpRight,
    Printer,
    DollarSign,
    TrendingUp,
    Download,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';

export default function AccountingIndex({ entries, filters = {}, summary = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedFlow, setSelectedFlow] = useState(filters.flow || 'all');
    const [selectedMethod, setSelectedMethod] = useState(filters.method || 'all');

    const applyFilters = (newFlow, newMethod, newSearch) => {
        router.get(
            '/admin/accounting',
            {
                flow: newFlow !== undefined ? newFlow : selectedFlow,
                method: newMethod !== undefined ? newMethod : selectedMethod,
                search: newSearch !== undefined ? newSearch : search,
            },
            { preserveState: true }
        );
    };

    const exportUrl = `/admin/accounting/export?flow=${encodeURIComponent(selectedFlow)}&method=${encodeURIComponent(selectedMethod)}&search=${encodeURIComponent(search)}`;

    return (
        <AdminLayout
            title="Accounting Cashbook & Journal"
            subtitle="Complete inflow & outflow ledger across Cash, GPay, and Bank Transfers"
            headerActions={
                <a href={exportUrl} className="hidden sm:inline-flex">
                    <Button variant="outline" size="sm">
                        <Download className="w-3.5 h-3.5" />
                        <span>Export CSV</span>
                    </Button>
                </a>
            }
        >
            <Head title="Accounting Journal - Karuthal Care" />

            {/* FINANCIAL SUMMARY CARDS */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-5 sm:mb-6 print:hidden">
                <Card>
                    <CardContent className="p-3.5 sm:p-4">
                        <div className="flex items-center justify-between text-emerald-700 gap-1">
                            <span className="text-[10px] sm:text-xs font-bold uppercase leading-tight">Inflows (Cr)</span>
                            <ArrowDownLeft className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                        </div>
                        <p className="text-lg sm:text-2xl font-black text-slate-900 mt-1.5 sm:mt-2">{formatCurrency(summary.total_inflow_credit)}</p>
                        <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">Payments &amp; fees</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-3.5 sm:p-4">
                        <div className="flex items-center justify-between text-rose-700 gap-1">
                            <span className="text-[10px] sm:text-xs font-bold uppercase leading-tight">Outflows (Dr)</span>
                            <ArrowUpRight className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                        </div>
                        <p className="text-lg sm:text-2xl font-black text-slate-900 mt-1.5 sm:mt-2">{formatCurrency(summary.total_outflow_debit)}</p>
                        <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">Salaries &amp; advances</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-3.5 sm:p-4">
                        <div className="flex items-center justify-between text-blue-700 gap-1">
                            <span className="text-[10px] sm:text-xs font-bold uppercase leading-tight">Net Retained</span>
                            <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                        </div>
                        <p className="text-lg sm:text-2xl font-black text-blue-700 mt-1.5 sm:mt-2">{formatCurrency(summary.net_cash_balance)}</p>
                        <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">Inflows minus payouts</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-3.5 sm:p-4">
                        <div className="flex items-center justify-between text-purple-700 gap-1">
                            <span className="text-[10px] sm:text-xs font-bold uppercase leading-tight">Office Earned</span>
                            <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                        </div>
                        <p className="text-lg sm:text-2xl font-black text-purple-700 mt-1.5 sm:mt-2">{formatCurrency(summary.total_commission)}</p>
                        <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">Agency commission</p>
                    </CardContent>
                </Card>
            </div>

            {/* FILTER BAR */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/80 mb-4 sm:mb-5 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 print:hidden">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        applyFilters(selectedFlow, selectedMethod, search);
                    }}
                    className="flex items-center gap-2 w-full lg:max-w-md"
                >
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 sm:top-2.5" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search note, booking code, patient, staff..."
                            className="pl-9 bg-slate-50 text-sm sm:text-xs"
                        />
                    </div>
                    <Button type="submit" size="sm" variant="secondary" className="shrink-0">
                        Filter
                    </Button>
                </form>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                    <Select
                        value={selectedFlow}
                        onChange={(e) => {
                            setSelectedFlow(e.target.value);
                            applyFilters(e.target.value, selectedMethod, search);
                        }}
                        className="sm:w-auto text-xs bg-slate-50 font-semibold"
                    >
                        <option value="all">All Cash Flows</option>
                        <option value="CREDIT">Inflow (Credit +)</option>
                        <option value="DEBIT">Outflow (Debit -)</option>
                    </Select>

                    <Select
                        value={selectedMethod}
                        onChange={(e) => {
                            setSelectedMethod(e.target.value);
                            applyFilters(selectedFlow, e.target.value, search);
                        }}
                        className="sm:w-auto text-xs bg-slate-50 font-semibold"
                    >
                        <option value="all">All Methods</option>
                        <option value="CASH">Cash</option>
                        <option value="GPAY">Google Pay (GPay)</option>
                        <option value="BANK_TRANSFER">Bank Transfer</option>
                    </Select>

                    <a href={exportUrl} className="col-span-2 sm:hidden">
                        <Button variant="outline" size="sm" className="w-full">
                            <Download className="w-3.5 h-3.5" />
                            <span>Export CSV</span>
                        </Button>
                    </a>

                    <Button variant="outline" size="sm" onClick={() => window.print()} className="hidden sm:inline-flex">
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print</span>
                    </Button>
                </div>
            </div>

            {/* PRINT HEADER */}
            <div className="hidden print:block mb-4 border-b-2 border-slate-900 pb-3">
                <div className="flex items-start justify-between">
                    <div>
                        <h2 className="text-xl font-black text-slate-900">KARUTHAL CARE HOME NURSE SERVICE</h2>
                        <p className="text-[11px] text-slate-700">Near Kalamassery Medical College, Ernakulam &bull; Ph: 9747406384</p>
                    </div>
                    <div className="text-right text-[11px]">
                        <p className="font-bold uppercase tracking-wider text-slate-900">ACCOUNTING CASHBOOK &amp; JOURNAL</p>
                        <p className="text-slate-600">Printed: {new Date().toLocaleDateString('en-IN')}</p>
                    </div>
                </div>
                <div className="grid grid-cols-4 gap-2 mt-3 pt-2 border-t border-slate-300 text-[10px]">
                    <div><span className="text-slate-500 block">Total Inflow (Cr)</span><strong>{formatCurrency(summary.total_inflow_credit)}</strong></div>
                    <div><span className="text-slate-500 block">Total Outflow (Dr)</span><strong>{formatCurrency(summary.total_outflow_debit)}</strong></div>
                    <div><span className="text-slate-500 block">Net Cash Balance</span><strong>{formatCurrency(summary.net_cash_balance)}</strong></div>
                    <div><span className="text-slate-500 block">Office Charges Earned</span><strong>{formatCurrency(summary.total_commission)}</strong></div>
                </div>
            </div>

            {/* MOBILE JOURNAL CARDS */}
            <div className="md:hidden space-y-2.5 mb-4 print:hidden">
                {entries.data?.length === 0 ? (
                    <Card>
                        <CardContent className="py-12 text-center text-sm text-slate-400">
                            No accounting transactions match your filter.
                        </CardContent>
                    </Card>
                ) : (
                    entries.data?.map((entry) => {
                        const isCredit = entry.flow_type === 'CREDIT';
                        const partyLabel =
                            !['CUSTOMER_PAYMENT', 'CUSTOMER_ADVANCE', 'OFFICE_COMMISSION'].includes(entry.entry_type) && entry.staff
                                ? `${entry.staff.name} (Nurse)`
                                : entry.booking?.patient
                                  ? `${entry.booking.patient.name} (Patient)`
                                  : '-';
                        return (
                            <Card key={`mobile-${entry.id}`}>
                                <CardContent className="p-3.5 space-y-2">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="space-y-1 min-w-0">
                                            <Badge
                                                variant={
                                                    entry.entry_type === 'OFFICE_COMMISSION'
                                                        ? 'purple'
                                                        : isCredit
                                                          ? 'success'
                                                          : 'destructive'
                                                }
                                            >
                                                {entry.entry_type.replaceAll('_', ' ')}
                                            </Badge>
                                            <p className="text-sm font-bold text-slate-900 truncate">{partyLabel}</p>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <span className={`text-base font-black block ${isCredit ? 'text-emerald-700' : 'text-rose-700'}`}>
                                                {isCredit ? '+' : '-'}{formatCurrency(entry.amount)}
                                            </span>
                                            <Badge variant="secondary" className="text-[10px] mt-0.5">{entry.payment_method}</Badge>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1.5 border-t border-slate-100">
                                        <span>{formatDate(entry.transaction_date)}</span>
                                        <span className="font-mono font-bold text-blue-700">{entry.booking?.booking_code || '-'}</span>
                                    </div>
                                    {entry.reference_note && (
                                        <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-100">
                                            {entry.reference_note}
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        );
                    })
                )}
            </div>

            {/* TRANSACTIONS JOURNAL TABLE (Desktop & Print) */}
            <Card className="overflow-hidden print:overflow-visible print:border-0 print:shadow-none print:rounded-none">
                <div className="hidden md:block print:block overflow-x-auto print:overflow-visible">
                    <table className="w-full text-left text-xs print:text-[10px]">
                        <thead className="bg-slate-900 text-white uppercase text-[11px] font-bold print:bg-slate-100 print:text-slate-900 print:border-y-2 print:border-slate-900">
                            <tr>
                                <th className="py-3.5 px-4 print:py-2 print:px-2">Date</th>
                                <th className="py-3.5 px-4 print:py-2 print:px-2">Case / Booking</th>
                                <th className="py-3.5 px-4 print:py-2 print:px-2">Entry Type</th>
                                <th className="py-3.5 px-4 print:py-2 print:px-2">Party (Patient / Staff)</th>
                                <th className="py-3.5 px-4 print:py-2 print:px-2">Method</th>
                                <th className="py-3.5 px-4 print:py-2 print:px-2">Reference Note</th>
                                <th className="py-3.5 px-4 print:py-2 print:px-2 text-right">Inflow (Cr)</th>
                                <th className="py-3.5 px-4 print:py-2 print:px-2 text-right">Outflow (Dr)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {entries.data?.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="py-12 text-center text-slate-400">
                                        No accounting transactions match your filter.
                                    </td>
                                </tr>
                            ) : (
                                entries.data?.map((entry) => {
                                    const isCredit = entry.flow_type === 'CREDIT';
                                    return (
                                        <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                                            <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                                                {formatDate(entry.transaction_date)}
                                            </td>
                                            <td className="py-3 px-4 font-mono font-bold text-blue-700 whitespace-nowrap">
                                                {entry.booking?.booking_code || '-'}
                                            </td>
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <Badge
                                                    variant={
                                                        entry.entry_type === 'OFFICE_COMMISSION'
                                                            ? 'purple'
                                                            : isCredit
                                                              ? 'success'
                                                              : 'destructive'
                                                    }
                                                >
                                                    {entry.entry_type.replaceAll('_', ' ')}
                                                </Badge>
                                            </td>
                                            <td className="py-3 px-4">
                                                {!['CUSTOMER_PAYMENT', 'CUSTOMER_ADVANCE', 'OFFICE_COMMISSION'].includes(entry.entry_type) && entry.staff ? (
                                                    <span className="font-semibold text-slate-900">{entry.staff.name} (Nurse)</span>
                                                ) : entry.booking?.patient ? (
                                                    <span className="font-semibold text-slate-900">{entry.booking.patient.name} (Patient)</span>
                                                ) : (
                                                    <span className="text-slate-400">-</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4">
                                                <Badge variant="secondary">{entry.payment_method}</Badge>
                                            </td>
                                            <td className="py-3 px-4 text-slate-600">{entry.reference_note || '-'}</td>
                                            <td className="py-3 px-4 text-right font-black text-emerald-700 whitespace-nowrap">
                                                {isCredit ? `+${formatCurrency(entry.amount)}` : '-'}
                                            </td>
                                            <td className="py-3 px-4 text-right font-black text-rose-700 whitespace-nowrap">
                                                {!isCredit ? `-${formatCurrency(entry.amount)}` : '-'}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                        {entries.data?.length > 0 && (
                            <tfoot className="hidden print:table-footer-group border-t-2 border-slate-900 bg-slate-100 font-bold text-[10px]">
                                <tr>
                                    <td colSpan="6" className="py-2 px-2 text-right uppercase">
                                        Journal Totals (Global):
                                    </td>
                                    <td className="py-2 px-2 text-right text-emerald-800">
                                        +{formatCurrency(summary.total_inflow_credit)}
                                    </td>
                                    <td className="py-2 px-2 text-right text-rose-800">
                                        -{formatCurrency(summary.total_outflow_debit)}
                                    </td>
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>

                {/* PAGINATION FOOTER */}
                {entries.last_page > 1 && (
                    <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs print:hidden">
                        <span className="text-slate-500 font-medium text-center sm:text-left">
                            Showing <strong>{entries.from}</strong> to <strong>{entries.to}</strong> of <strong>{entries.total}</strong> entries
                        </span>
                        <div className="flex items-center justify-between sm:justify-end gap-2">
                            {entries.prev_page_url ? (
                                <Link href={entries.prev_page_url} preserveState>
                                    <Button variant="outline" size="sm">
                                        <ChevronLeft className="w-3.5 h-3.5" /> Prev
                                    </Button>
                                </Link>
                            ) : (
                                <Button variant="outline" size="sm" disabled>
                                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                                </Button>
                            )}
                            <span className="px-2.5 font-bold text-slate-700">
                                Page {entries.current_page} / {entries.last_page}
                            </span>
                            {entries.next_page_url ? (
                                <Link href={entries.next_page_url} preserveState>
                                    <Button variant="outline" size="sm">
                                        Next <ChevronRight className="w-3.5 h-3.5" />
                                    </Button>
                                </Link>
                            ) : (
                                <Button variant="outline" size="sm" disabled>
                                    Next <ChevronRight className="w-3.5 h-3.5" />
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </Card>
        </AdminLayout>
    );
}
