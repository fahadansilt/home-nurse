import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { PrintHeader } from '@/Components/PrintHeader';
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

export default function AccountingIndex({ entries, monthOptions = [], filters = {}, summary = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedMonth, setSelectedMonth] = useState(filters.month || 'all');
    const [selectedFlow, setSelectedFlow] = useState(filters.flow || 'all');
    const [selectedMethod, setSelectedMethod] = useState(filters.method || 'all');

    const months = [{ key: 'all', label: 'All Dates' }, ...monthOptions];

    const applyFilters = (newFlow, newMethod, newSearch, newMonth) => {
        router.get(
            '/admin/accounting',
            {
                month: newMonth !== undefined ? newMonth : selectedMonth,
                flow: newFlow !== undefined ? newFlow : selectedFlow,
                method: newMethod !== undefined ? newMethod : selectedMethod,
                search: newSearch !== undefined ? newSearch : search,
            },
            { preserveState: true }
        );
    };

    const filterQuery = `month=${encodeURIComponent(selectedMonth)}&flow=${encodeURIComponent(selectedFlow)}&method=${encodeURIComponent(selectedMethod)}&search=${encodeURIComponent(search)}`;
    const exportUrl = `/admin/accounting/export?${filterQuery}`;
    const printUrl = `/admin/accounting/print?${filterQuery}`;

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
                        <div className="flex items-center justify-between text-slate-600 gap-1">
                            <span className="text-[10px] sm:text-xs font-bold uppercase leading-tight">Net Retained</span>
                            <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-slate-400" />
                        </div>
                        <p className="text-lg sm:text-2xl font-black text-slate-900 mt-1.5 sm:mt-2">{formatCurrency(summary.net_cash_balance)}</p>
                        <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">Inflows minus payouts</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-3.5 sm:p-4">
                        <div className="flex items-center justify-between text-slate-600 gap-1">
                            <span className="text-[10px] sm:text-xs font-bold uppercase leading-tight">Office Earned</span>
                            <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-slate-400" />
                        </div>
                        <p className="text-lg sm:text-2xl font-black text-slate-900 mt-1.5 sm:mt-2">{formatCurrency(summary.total_commission)}</p>
                        <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">Agency commission</p>
                    </CardContent>
                </Card>
            </div>

            {/* MONTH FILTER TABS */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-1.5 sm:p-2 mb-3.5 sm:mb-4 shadow-sm overflow-x-auto print:hidden">
                <div className="flex space-x-1.5 min-w-max">
                    {months.map((m) => {
                        const isSelected = selectedMonth === m.key;
                        return (
                            <button
                                key={m.key}
                                type="button"
                                onClick={() => {
                                    setSelectedMonth(m.key);
                                    applyFilters(selectedFlow, selectedMethod, search, m.key);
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

            {/* FILTER BAR */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/80 mb-4 sm:mb-5 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 print:hidden">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        applyFilters(selectedFlow, selectedMethod, search, selectedMonth);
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

                    <a href={exportUrl} className="sm:hidden">
                        <Button variant="outline" size="sm" className="w-full">
                            <Download className="w-3.5 h-3.5" />
                            <span>Export CSV</span>
                        </Button>
                    </a>

                    <a href={printUrl} className="w-full sm:w-auto">
                        <Button type="button" variant="outline" size="sm" className="w-full sm:w-auto">
                            <Printer className="w-3.5 h-3.5" />
                            <span>Print</span>
                        </Button>
                    </a>
                </div>
            </div>

            {/* PRINT HEADER */}
            <PrintHeader
                title="Accounting Cashbook & Journal"
                meta={`Period: ${selectedMonth === 'all' ? 'All Months' : (monthOptions.find((m) => m.key === selectedMonth)?.label || selectedMonth)} • Flow: ${selectedFlow === 'all' ? 'All' : selectedFlow} • Method: ${selectedMethod === 'all' ? 'All' : selectedMethod}`}
                summaryItems={[
                    { label: 'Total Inflow (Cr)', value: formatCurrency(summary.total_inflow_credit) },
                    { label: 'Total Outflow (Dr)', value: formatCurrency(summary.total_outflow_debit) },
                    { label: 'Net Cash Balance', value: formatCurrency(summary.net_cash_balance) },
                    { label: 'Office Earned', value: formatCurrency(summary.total_commission) },
                ]}
            />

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
                                            <Badge variant="outline">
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
                                        <span className="font-mono font-semibold text-slate-600">{entry.booking?.booking_code || '-'}</span>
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
                    <table className="w-full text-left text-xs print-register-table">
                        <thead className="bg-slate-100 text-slate-700 uppercase text-[11px] font-bold border-b border-slate-200">
                            <tr>
                                <th className="py-3.5 px-4">Date</th>
                                <th className="py-3.5 px-4">Case / Booking</th>
                                <th className="py-3.5 px-4">Entry Type</th>
                                <th className="py-3.5 px-4">Party (Patient / Staff)</th>
                                <th className="py-3.5 px-4">Method</th>
                                <th className="py-3.5 px-4">Reference Note</th>
                                <th className="py-3.5 px-4 text-right">Inflow (Cr)</th>
                                <th className="py-3.5 px-4 text-right">Outflow (Dr)</th>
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
                                            <td className="py-3 px-4 font-mono font-semibold text-slate-600 whitespace-nowrap">
                                                {entry.booking?.booking_code || '-'}
                                            </td>
                                            <td className="py-3 px-4 whitespace-nowrap print:whitespace-normal">
                                                <Badge variant="outline">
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
                            <tfoot className="hidden print:table-footer-group">
                                <tr>
                                    <td colSpan="6" className="text-right uppercase">
                                        Journal Totals (Global):
                                    </td>
                                    <td className="text-right text-emerald-700 whitespace-nowrap">
                                        +{formatCurrency(summary.total_inflow_credit)}
                                    </td>
                                    <td className="text-right text-rose-700 whitespace-nowrap">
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
