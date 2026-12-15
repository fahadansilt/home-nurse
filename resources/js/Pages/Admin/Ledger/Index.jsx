import React, { useMemo, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { PrintHeader } from '@/Components/PrintHeader';
import { Card, CardContent } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Dialog } from '@/Components/ui/dialog';
import { Input, Label, Select, Textarea } from '@/Components/ui/input';
import { formatCurrency, formatDate, toInputDate } from '@/lib/utils';
import {
    Search,
    Phone,
    UserPlus,
    CreditCard,
    Printer,
    ChevronDown,
    ChevronUp,
    Hospital,
    Home,
    Layers,
    Edit3,
    Download,
    Trash2,
    CheckCircle2,
    ReceiptText,
} from 'lucide-react';

function formatMonthLabel(monthKey) {
    const [y, m] = monthKey.split('-');
    const date = new Date(Number(y), Number(m) - 1, 1);
    if (Number.isNaN(date.getTime())) return monthKey;
    return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

function parseDaysCountFromDisplay(display) {
    if (!display) return null;
    const str = String(display).trim();
    const mixed = str.match(/(\d+)\s+(\d+)\/(\d+)/);
    if (mixed && Number(mixed[3]) > 0) {
        return Number((Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3])).toFixed(2));
    }
    const num = str.match(/(\d+(?:\.\d+)?)/);
    return num ? Number(num[1]) : null;
}

function formatDaysLabel(days) {
    const n = Number(days);
    if (Number.isNaN(n) || n <= 0) return '';
    return `${n} ${n === 1 ? 'day' : 'days'}`;
}

function parseCalendarUtcMs(value) {
    if (!value) return null;
    const str = String(value).trim();
    const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
        return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
    const d = new Date(str);
    if (Number.isNaN(d.getTime())) return null;
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

function computeElapsedDays(inStr, outStr) {
    const inMs = parseCalendarUtcMs(inStr);
    const outMs = parseCalendarUtcMs(outStr);
    if (inMs === null || outMs === null || outMs <= inMs) {
        return null;
    }
    return Math.round((outMs - inMs) / (1000 * 60 * 60 * 24));
}

function getShiftRateBasis(shift) {
    if (!shift) {
        return { days: 0, salary: 0, dailyRate: 0 };
    }
    const rawDays = Number(shift.duty_days_count);
    const days = rawDays > 0 ? rawDays : parseDaysCountFromDisplay(shift.duty_days_display) || 1;
    const salary = Number(shift.shift_salary || 0);
    const dailyRate = days > 0 && salary > 0 ? salary / days : 0;
    return { days, salary, dailyRate };
}

function getPreviousShiftForBooking(booking) {
    const shifts = booking?.shifts || [];
    const active = [...shifts].reverse().find((s) => s.shift_status === 'active');
    if (active) return active;
    return [...shifts].reverse().find((s) => s.shift_status !== 'cancelled') || null;
}

function resolveBookingContacts(booking) {
    const contacts = booking?.patient?.contacts || [];
    const primaryContact = contacts.find((c) => c.is_primary) || contacts[0] || null;
    const relativeContact = primaryContact
        ? contacts.find((c) => c.id !== primaryContact.id) || null
        : null;
    return { primaryContact, relativeContact };
}

function getBookingBillBasis(booking) {
    if (!booking) {
        return { beforeBill: 0, beforeOfficeFee: 0, alreadyPaid: 0, plannedDays: 0, dailyBillRate: 0 };
    }
    const beforeBill = Number(booking.billing?.total_customer_charge || 0);
    const beforeOfficeFee = Number(booking.billing?.office_charge || 0);
    const alreadyPaid = Number(booking.billing?.customer_paid_total || 0);
    const pkgDays = Number(booking.package_duration_days || 0);
    const shiftDaysSum = (booking.shifts || [])
        .filter((s) => s.shift_status !== 'cancelled')
        .reduce((sum, s) => sum + (Number(s.duty_days_count) || parseDaysCountFromDisplay(s.duty_days_display) || 0), 0);
    const plannedDays = pkgDays > 0 ? pkgDays : (shiftDaysSum > 0 ? shiftDaysSum : 28);
    const dailyBillRate = plannedDays > 0 && beforeBill > 0 ? beforeBill / plannedDays : 0;
    return { beforeBill, beforeOfficeFee, alreadyPaid, plannedDays, dailyBillRate };
}

export default function LedgerIndex({
    bookings = [],
    availableMonths = [],
    filters = {},
    summary = {},
    staffList = [],
    hospitalsList = [],
}) {
    const [selectedMonth, setSelectedMonth] = useState(filters.month || 'all');
    const [searchQuery, setSearchQuery] = useState(filters.search || '');
    const [selectedType, setSelectedType] = useState(filters.type || 'all');
    const [selectedStatus, setSelectedStatus] = useState(filters.status || 'all');

    const [expandedRows, setExpandedRows] = useState({});
    const [isNewBookingOpen, setIsNewBookingOpen] = useState(false);
    const [isEditBookingOpen, setIsEditBookingOpen] = useState(false);
    const [isAddShiftOpen, setIsAddShiftOpen] = useState(false);
    const [isEditShiftOpen, setIsEditShiftOpen] = useState(false);
    const [isPaymentOpen, setIsPaymentOpen] = useState(false);
    const [activeBooking, setActiveBooking] = useState(null);
    const [activeShift, setActiveShift] = useState(null);
    const [handoverCustomized, setHandoverCustomized] = useState(false);

    const toggleRow = (id) => {
        setExpandedRows((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const months = useMemo(() => {
        const defaults = ['2026-12', '2026-11', '2026-10', '2026-09', '2026-08', '2026-07', '2026-06', '2026-05', '2026-04', '2026-03'];
        const merged = Array.from(new Set([...availableMonths, ...defaults])).sort().reverse();
        return [{ key: 'all', label: 'All Dates' }, ...merged.map((k) => ({ key: k, label: formatMonthLabel(k) }))];
    }, [availableMonths]);

    const applyFilters = (newMonth, newType, newSearch, newStatus) => {
        router.get(
            '/admin/ledger',
            {
                month: newMonth !== undefined ? newMonth : selectedMonth,
                type: newType !== undefined ? newType : selectedType,
                search: newSearch !== undefined ? newSearch : searchQuery,
                status: newStatus !== undefined ? newStatus : selectedStatus,
            },
            { preserveState: true }
        );
    };

    const filterQuery = `month=${encodeURIComponent(selectedMonth)}&type=${encodeURIComponent(selectedType)}&search=${encodeURIComponent(searchQuery)}&status=${encodeURIComponent(selectedStatus)}`;
    const exportCsvUrl = `/admin/ledger/export?${filterQuery}`;
    const printUrl = `/admin/ledger/print?${filterQuery}`;

    // 1. NEW BOOKING FORM
    const newBookingForm = useForm({
        patient_name: '',
        patient_gender: 'male',
        patient_age: '',
        patient_weight: '',
        patient_category: 'general_care',
        bystander_name: '',
        bystander_phone: '',
        bystander_alt_phone: '',
        relative_name: '',
        relative_phone: '',
        relationship: 'bystander',
        service_type: 'hospital_duty',
        location_name: 'Government Medical College (GMC)',
        hospital_id: hospitalsList[0]?.id || '',
        ward: '',
        care_of: '',
        duty_start_date: toInputDate(new Date()),
        duty_end_date: '',
        package_duration_days: '28',
        staff_id: staffList[0]?.id || '',
        duty_days_display: '28 days',
        duty_days_count: '28',
        shift_salary: '23000',
        office_charge: '2000',
        total_customer_charge: '25000',
        customer_advance_paid: '2000',
        staff_advance_paid: '0',
        remarks: '',
    });

    // 2. EDIT BOOKING FORM
    const editBookingForm = useForm({
        patient_name: '',
        patient_gender: 'male',
        patient_age: '',
        patient_weight: '',
        bystander_name: '',
        bystander_phone: '',
        bystander_alt_phone: '',
        relative_name: '',
        relative_phone: '',
        service_type: 'hospital_duty',
        location_name: '',
        hospital_id: '',
        ward: '',
        care_of: '',
        duty_start_date: '',
        duty_end_date: '',
        status: 'active',
        total_customer_charge: '0',
        office_charge: '0',
        remarks: '',
    });

    // 3. ADD SHIFT HANDOVER FORM
    const addShiftForm = useForm({
        staff_id: staffList[0]?.id || '',
        duty_in_at: toInputDate(new Date()),
        duty_out_at: '',
        duty_days_display: '7 days',
        duty_days_count: '7',
        shift_salary: '7000',
        staff_advance_paid: '0',
        handover_notes: 'Shift handover',
        close_previous_shift: true,
    });

    // 4. EDIT / COMPLETE SHIFT FORM
    const editShiftForm = useForm({
        staff_id: '',
        duty_in_at: '',
        duty_out_at: '',
        duty_days_display: '',
        duty_days_count: '1',
        shift_salary: '0',
        shift_status: 'active',
        handover_notes: '',
    });

    // 5. RECORD PAYMENT FORM
    const paymentForm = useForm({
        entry_type: 'CUSTOMER_PAYMENT',
        amount: '',
        payment_method: 'CASH',
        transaction_date: new Date().toISOString().split('T')[0],
        staff_id: '',
        reference_note: '',
    });

    const handleCreateBooking = (e) => {
        e.preventDefault();
        newBookingForm.post('/admin/ledger/bookings', {
            onSuccess: () => {
                setIsNewBookingOpen(false);
                newBookingForm.reset();
            },
        });
    };

    const openEditBooking = (booking) => {
        const { primaryContact: contact, relativeContact } = resolveBookingContacts(booking);
        setActiveBooking(booking);
        editBookingForm.setData({
            patient_name: booking.patient?.name || '',
            patient_gender: booking.patient?.gender || 'male',
            patient_age: booking.patient?.age || '',
            patient_weight: booking.patient?.weight ?? '',
            bystander_name: contact?.name || '',
            bystander_phone: contact?.phone || '',
            bystander_alt_phone: contact?.alternate_phone || '',
            relative_name: relativeContact?.name || '',
            relative_phone: relativeContact?.phone || '',
            service_type: booking.service_type || 'hospital_duty',
            location_name: booking.location_name || '',
            hospital_id: booking.hospital_id || '',
            ward: booking.ward || '',
            care_of: booking.care_of || '',
            duty_start_date: toInputDate(booking.duty_start_date),
            duty_end_date: toInputDate(booking.duty_end_date),
            status: booking.status || 'active',
            total_customer_charge: String(booking.billing?.total_customer_charge ?? 0),
            office_charge: String(booking.billing?.office_charge ?? 0),
            remarks: booking.remarks || '',
        });
        setIsEditBookingOpen(true);
    };

    const bookingBillBasis = getBookingBillBasis(activeBooking);

    const computeBookingDays = (startStr, endStr) => {
        if (!startStr || !endStr) return null;
        if (startStr === endStr) return 1;
        return computeElapsedDays(startStr, endStr);
    };

    const actualBookingDays = computeBookingDays(editBookingForm.data.duty_start_date, editBookingForm.data.duty_end_date);
    const proRataBookingBill =
        actualBookingDays !== null && bookingBillBasis.dailyBillRate > 0
            ? Math.round(actualBookingDays * bookingBillBasis.dailyBillRate)
            : null;
    const isBillClampedToPaid = proRataBookingBill !== null && proRataBookingBill < bookingBillBasis.alreadyPaid;
    const isBillBelowPaid =
        activeBooking !== null && Number(editBookingForm.data.total_customer_charge || 0) < bookingBillBasis.alreadyPaid;

    const recalculateBookingDates = (nextStart, nextEnd, nextStatus) => {
        const nextData = {
            ...editBookingForm.data,
            duty_start_date: nextStart,
            duty_end_date: nextEnd,
            status: nextStatus,
        };
        const days = computeBookingDays(nextStart, nextEnd);
        if (days !== null && bookingBillBasis.dailyBillRate > 0) {
            const proRata = Math.round(days * bookingBillBasis.dailyBillRate);
            nextData.total_customer_charge = String(Math.max(bookingBillBasis.alreadyPaid, proRata));
        }
        editBookingForm.setData(nextData);
    };

    const handleEditBookingFieldChange = (field, value) => {
        if (field === 'status') {
            if (value === 'completed' && !editBookingForm.data.duty_end_date) {
                recalculateBookingDates(editBookingForm.data.duty_start_date, toInputDate(new Date()), value);
                return;
            }
            editBookingForm.setData('status', value);
            return;
        }

        if (field === 'duty_end_date') {
            if (!value) {
                editBookingForm.setData({
                    ...editBookingForm.data,
                    duty_end_date: '',
                    total_customer_charge: String(bookingBillBasis.beforeBill),
                });
                return;
            }
            recalculateBookingDates(editBookingForm.data.duty_start_date, value, editBookingForm.data.status);
            return;
        }

        if (field === 'duty_start_date') {
            if (editBookingForm.data.duty_end_date) {
                recalculateBookingDates(value, editBookingForm.data.duty_end_date, editBookingForm.data.status);
                return;
            }
            editBookingForm.setData('duty_start_date', value);
        }
    };

    const handleUpdateBooking = (e) => {
        e.preventDefault();
        if (!activeBooking || isBillBelowPaid) return;
        editBookingForm.put(`/admin/ledger/bookings/${activeBooking.id}`, {
            onSuccess: () => setIsEditBookingOpen(false),
        });
    };

    const handleDeleteBooking = (booking) => {
        if (!window.confirm(`Are you sure you want to delete booking ${booking.booking_code} for ${booking.patient?.name}?`)) {
            return;
        }
        router.delete(`/admin/ledger/bookings/${booking.id}`, {
            onSuccess: () => setIsEditBookingOpen(false),
        });
    };

    const openAddShift = (booking) => {
        const prevShift = getPreviousShiftForBooking(booking);
        const { days: prevDays, salary: prevSalary, dailyRate: prevRate } = getShiftRateBasis(prevShift);
        const todayDate = toInputDate(new Date());

        let defaultDays = 7;
        let defaultSalary = 7000;

        if (prevShift && prevDays > 0) {
            const prevInDate = toInputDate(prevShift.duty_in_at);
            const workedDays =
                prevShift.shift_status === 'active' && !prevShift.duty_out_at
                    ? computeElapsedDays(prevInDate, todayDate)
                    : null;

            defaultDays =
                workedDays !== null && prevDays > workedDays
                    ? Math.max(1, prevDays - workedDays)
                    : prevDays;

            defaultSalary = prevRate > 0 ? Math.round(defaultDays * prevRate) : prevSalary;
        }

        const defaultReplacementStaffId =
            staffList.find((s) => String(s.id) !== String(prevShift?.staff_id))?.id || staffList[0]?.id || '';

        setActiveBooking(booking);
        setHandoverCustomized(false);
        addShiftForm.setData({
            staff_id: defaultReplacementStaffId,
            duty_in_at: todayDate,
            duty_out_at: '',
            duty_days_display: formatDaysLabel(defaultDays) || '7 days',
            duty_days_count: String(defaultDays),
            shift_salary: String(defaultSalary),
            staff_advance_paid: '0',
            handover_notes: 'Shift handover',
            close_previous_shift: true,
        });
        setIsAddShiftOpen(true);
    };

    const handleAddShift = (e) => {
        e.preventDefault();
        if (!activeBooking) return;
        addShiftForm.post(`/admin/ledger/bookings/${activeBooking.id}/shifts`, {
            onSuccess: () => setIsAddShiftOpen(false),
        });
    };

    const handoverPrevShift = getPreviousShiftForBooking(activeBooking);
    const handoverPrevBasis = getShiftRateBasis(handoverPrevShift);
    const handoverWorkedDays =
        handoverPrevShift && handoverPrevShift.shift_status === 'active' && !handoverPrevShift.duty_out_at
            ? computeElapsedDays(toInputDate(handoverPrevShift.duty_in_at), addShiftForm.data.duty_in_at)
            : null;
    const handoverPrevAdjustedSalary =
        handoverWorkedDays !== null && handoverPrevBasis.dailyRate > 0
            ? Math.round(handoverWorkedDays * handoverPrevBasis.dailyRate)
            : handoverPrevBasis.salary;

    const handleAddShiftTimeChange = (field, value) => {
        const nextIn = field === 'duty_in_at' ? value : addShiftForm.data.duty_in_at;
        const nextOut = field === 'duty_out_at' ? value : addShiftForm.data.duty_out_at;
        const elapsedDays = computeElapsedDays(nextIn, nextOut);

        if (elapsedDays !== null) {
            const updates = {
                ...addShiftForm.data,
                [field]: value,
                duty_days_count: String(elapsedDays),
                duty_days_display: formatDaysLabel(elapsedDays),
            };
            if (handoverPrevBasis.dailyRate > 0) {
                updates.shift_salary = String(Math.round(elapsedDays * handoverPrevBasis.dailyRate));
            }
            addShiftForm.setData(updates);
            return;
        }

        if (
            field === 'duty_in_at' &&
            !handoverCustomized &&
            handoverPrevShift?.shift_status === 'active' &&
            !handoverPrevShift?.duty_out_at &&
            handoverPrevBasis.days > 0
        ) {
            const workedDays = computeElapsedDays(toInputDate(handoverPrevShift.duty_in_at), value);
            const remainingDays =
                workedDays !== null && handoverPrevBasis.days > workedDays
                    ? Math.max(1, handoverPrevBasis.days - workedDays)
                    : handoverPrevBasis.days;
            const updates = {
                ...addShiftForm.data,
                duty_in_at: value,
                duty_days_count: String(remainingDays),
                duty_days_display: formatDaysLabel(remainingDays),
            };
            if (handoverPrevBasis.dailyRate > 0) {
                updates.shift_salary = String(Math.round(remainingDays * handoverPrevBasis.dailyRate));
            }
            addShiftForm.setData(updates);
            return;
        }

        addShiftForm.setData(field, value);
    };

    const handleAddShiftDaysCountChange = (value) => {
        setHandoverCustomized(true);
        const numDays = Number(value);
        if (!Number.isNaN(numDays) && numDays > 0) {
            const updates = {
                ...addShiftForm.data,
                duty_days_count: value,
                duty_days_display: formatDaysLabel(numDays),
            };
            if (handoverPrevBasis.dailyRate > 0) {
                updates.shift_salary = String(Math.round(numDays * handoverPrevBasis.dailyRate));
            }
            addShiftForm.setData(updates);
        } else {
            addShiftForm.setData('duty_days_count', value);
        }
    };

    const openEditShift = (shift) => {
        const resolvedDays =
            Number(shift.duty_days_count) > 0
                ? Number(shift.duty_days_count)
                : parseDaysCountFromDisplay(shift.duty_days_display) || 1;
        setActiveShift(shift);
        editShiftForm.setData({
            staff_id: String(shift.staff_id || ''),
            duty_in_at: toInputDate(shift.duty_in_at),
            duty_out_at: toInputDate(shift.duty_out_at),
            duty_days_display: formatDaysLabel(resolvedDays),
            duty_days_count: String(resolvedDays),
            shift_salary: String(shift.shift_salary ?? 0),
            shift_status: shift.shift_status || 'active',
            handover_notes: shift.handover_notes || '',
        });
        setIsEditShiftOpen(true);
    };

    const handleUpdateShift = (e) => {
        e.preventDefault();
        if (!activeShift) return;
        editShiftForm.put(`/admin/ledger/shifts/${activeShift.id}`, {
            onSuccess: () => setIsEditShiftOpen(false),
        });
    };

    const { days: originalShiftDays, salary: originalShiftSalary, dailyRate: originalDailyRate } =
        getShiftRateBasis(activeShift);

    const handleEditShiftTimeChange = (field, value) => {
        const nextIn = field === 'duty_in_at' ? value : editShiftForm.data.duty_in_at;
        const nextOut = field === 'duty_out_at' ? value : editShiftForm.data.duty_out_at;
        const elapsedDays = computeElapsedDays(nextIn, nextOut);

        if (elapsedDays !== null) {
            const updates = {
                ...editShiftForm.data,
                [field]: value,
                duty_days_count: String(elapsedDays),
                duty_days_display: formatDaysLabel(elapsedDays),
            };
            if (originalDailyRate > 0) {
                updates.shift_salary = String(Math.round(elapsedDays * originalDailyRate));
            }
            editShiftForm.setData(updates);
        } else {
            editShiftForm.setData(field, value);
        }
    };

    const handleEditShiftDaysChange = (value) => {
        const numDays = Number(value);
        if (!Number.isNaN(numDays) && numDays > 0) {
            const updates = {
                ...editShiftForm.data,
                duty_days_count: value,
                duty_days_display: formatDaysLabel(numDays),
            };
            if (originalDailyRate > 0) {
                updates.shift_salary = String(Math.round(numDays * originalDailyRate));
            }
            editShiftForm.setData(updates);
        } else {
            editShiftForm.setData('duty_days_count', value);
        }
    };

    const openPayment = (booking) => {
        setActiveBooking(booking);
        const custDue = Math.max(0, Number(booking.billing?.total_customer_charge || 0) - Number(booking.billing?.customer_paid_total || 0));
        paymentForm.setData({
            entry_type: 'CUSTOMER_PAYMENT',
            amount: custDue > 0 ? String(custDue) : '',
            payment_method: 'CASH',
            transaction_date: new Date().toISOString().split('T')[0],
            staff_id: '',
            reference_note: '',
        });
        setIsPaymentOpen(true);
    };

    const handleRecordPayment = (e) => {
        e.preventDefault();
        if (!activeBooking) return;
        paymentForm.post(`/admin/ledger/bookings/${activeBooking.id}/payments`, {
            onSuccess: () => setIsPaymentOpen(false),
        });
    };

    const activeCustDue = activeBooking
        ? Math.max(0, Number(activeBooking.billing?.total_customer_charge || 0) - Number(activeBooking.billing?.customer_paid_total || 0))
        : 0;
    const activeStaffDue = activeBooking
        ? Math.max(0, Number(activeBooking.billing?.total_staff_salary || 0) - Number(activeBooking.billing?.staff_paid_total || 0))
        : 0;

    return (
        <AdminLayout
            title="Duty & Booking Ledger"
            subtitle="Complete register of hospital bystanders, home care packages, staff shift handovers & accounting"
            openNewBookingModal={() => setIsNewBookingOpen(true)}
            headerActions={
                <a href={exportCsvUrl} className="hidden sm:inline-flex">
                    <Button variant="outline" size="sm">
                        <Download className="w-3.5 h-3.5" />
                        <span>Export CSV</span>
                    </Button>
                </a>
            }
        >
            <Head title="Duty Ledger - Karuthal Care" />

            {/* SUMMARY KPI STRIP */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3 mb-4 sm:mb-5 print:hidden">
                <Card>
                    <CardContent className="p-3 sm:p-3.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Filtered Cases</span>
                        <p className="text-lg sm:text-xl font-black text-slate-900 mt-0.5">{summary.total_bookings ?? bookings.length}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-3 sm:p-3.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Office Charges</span>
                        <p className="text-lg sm:text-xl font-black text-emerald-700 mt-0.5">{formatCurrency(summary.office_charge_total)}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-3 sm:p-3.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Customer Billed</span>
                        <p className="text-lg sm:text-xl font-black text-slate-900 mt-0.5">{formatCurrency(summary.customer_billing_total)}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-3 sm:p-3.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Customer Due</span>
                        <p className="text-lg sm:text-xl font-black text-amber-700 mt-0.5">{formatCurrency(summary.customer_due_total)}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-3 sm:p-3.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Staff Salaries</span>
                        <p className="text-lg sm:text-xl font-black text-slate-900 mt-0.5">{formatCurrency(summary.staff_salary_total)}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-3 sm:p-3.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Staff Due</span>
                        <p className="text-lg sm:text-xl font-black text-rose-700 mt-0.5">{formatCurrency(summary.staff_due_total)}</p>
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
                                onClick={() => {
                                    setSelectedMonth(m.key);
                                    applyFilters(m.key, selectedType, searchQuery, selectedStatus);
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

            {/* SEARCH & FILTER BAR */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3 sm:p-4 mb-4 sm:mb-5 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 print:hidden">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        applyFilters(selectedMonth, selectedType, searchQuery, selectedStatus);
                    }}
                    className="flex items-center gap-2 w-full lg:max-w-md"
                >
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 sm:top-2.5" />
                        <Input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search patient, phone, hospital, staff..."
                            className="pl-9 bg-slate-50 text-sm sm:text-xs"
                        />
                    </div>
                    <Button type="submit" size="sm" variant="secondary" className="shrink-0">
                        Search
                    </Button>
                </form>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                    <Select
                        value={selectedType}
                        onChange={(e) => {
                            setSelectedType(e.target.value);
                            applyFilters(selectedMonth, e.target.value, searchQuery, selectedStatus);
                        }}
                        className="sm:w-auto text-xs bg-slate-50 font-semibold"
                    >
                        <option value="all">All Care Types</option>
                        <option value="hospital_duty">Hospital Duty</option>
                        <option value="home_care">Home Care</option>
                        <option value="delivery_care">Delivery Care</option>
                        <option value="ambulance">Ambulance</option>
                    </Select>

                    <Select
                        value={selectedStatus}
                        onChange={(e) => {
                            setSelectedStatus(e.target.value);
                            applyFilters(selectedMonth, selectedType, searchQuery, e.target.value);
                        }}
                        className="sm:w-auto text-xs bg-slate-50 font-semibold"
                    >
                        <option value="all">All Statuses</option>
                        <option value="active">Active Only</option>
                        <option value="completed">Completed Only</option>
                        <option value="cancelled">Cancelled</option>
                    </Select>

                    <a href={exportCsvUrl} className="sm:hidden">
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
                title="Duty Register & Accounting Ledger"
                meta={`Period: ${selectedMonth === 'all' ? 'All Months' : formatMonthLabel(selectedMonth)}`}
                summaryItems={[
                    { label: 'Total Cases', value: summary.total_bookings ?? bookings.length },
                    { label: 'Office Fees', value: formatCurrency(summary.office_charge_total) },
                    { label: 'Cust. Billed', value: formatCurrency(summary.customer_billing_total) },
                    { label: 'Cust. Due', value: formatCurrency(summary.customer_due_total) },
                    { label: 'Staff Salaries', value: formatCurrency(summary.staff_salary_total) },
                    { label: 'Staff Due', value: formatCurrency(summary.staff_due_total) },
                ]}
            />

            {/* MOBILE & TABLET DUTY CARDS */}
            <div className="lg:hidden space-y-3 mb-4 print:hidden">
                {bookings.length === 0 ? (
                    <Card>
                        <CardContent className="py-12 text-center text-sm text-slate-400">
                            No duty records found for the selected filter. Tap <strong>+ New</strong> to add one.
                        </CardContent>
                    </Card>
                ) : (
                    bookings.map((b) => {
                        const { primaryContact, relativeContact } = resolveBookingContacts(b);
                        const shifts = b.shifts || [];
                        const latestShift = shifts[shifts.length - 1];
                        const isExpanded = !!expandedRows[b.id];

                        const billing = b.billing || {};
                        const officeCharge = Number(billing.office_charge || 0);
                        const custTotal = Number(billing.total_customer_charge || 0);
                        const custPaid = Number(billing.customer_paid_total || 0);
                        const custDue = Math.max(0, custTotal - custPaid);
                        const staffSalary = Number(billing.total_staff_salary || 0);
                        const staffPaid = Number(billing.staff_paid_total || 0);
                        const staffDue = Math.max(0, staffSalary - staffPaid);

                        return (
                            <Card key={`mobile-${b.id}`} className="overflow-hidden">
                                <CardContent className="p-3.5 space-y-3">
                                    {/* Top Row: Patient + Status */}
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <span className="font-extrabold text-base text-slate-900">{b.patient?.name}</span>
                                                {b.patient?.age && <span className="text-xs text-slate-500">({b.patient.age}y)</span>}
                                                {b.patient?.weight && <span className="text-xs text-slate-500">{b.patient.weight} kg</span>}
                                                <span className="text-[10px] px-1.5 py-0.5 rounded uppercase font-bold bg-slate-100 text-slate-600">
                                                    {b.patient?.gender?.[0] || 'M'}
                                                </span>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px]">
                                                <span className="font-mono font-semibold text-slate-600">{b.booking_code}</span>
                                                <span className="text-slate-400">&bull;</span>
                                                <span className="font-medium text-slate-600">{formatDate(b.duty_start_date)}</span>
                                                {b.care_of && (
                                                    <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[10px]">
                                                        C/O: {b.care_of}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <Badge variant={b.status === 'active' ? 'success' : b.status === 'completed' ? 'secondary' : 'destructive'}>
                                            {b.status}
                                        </Badge>
                                    </div>

                                    {/* Location & Contact */}
                                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 space-y-2 text-xs">
                                        <div className="flex items-start gap-2">
                                            {b.service_type === 'home_care' ? (
                                                <Home className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                                            ) : (
                                                <Hospital className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <p className="font-bold text-slate-900 leading-snug">{b.location_name}</p>
                                                {b.ward && (
                                                    <span className="text-[10px] text-slate-600 font-semibold bg-white border border-slate-200 px-1.5 py-0.5 rounded mt-1 inline-block">
                                                        {b.ward}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {primaryContact && (
                                            <div className="space-y-1.5 pt-1.5 border-t border-slate-200/70">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="text-slate-600">
                                                        <strong className="text-slate-800">{primaryContact.name}</strong> ({primaryContact.relationship})
                                                    </span>
                                                    <a
                                                        href={`tel:${primaryContact.phone}`}
                                                        className="inline-flex items-center gap-1 font-bold text-slate-800 bg-white border border-slate-200 px-2.5 py-1 rounded-lg text-xs hover:text-blue-700"
                                                    >
                                                        <Phone className="w-3 h-3 text-slate-500" /> {primaryContact.phone}
                                                    </a>
                                                </div>
                                                {relativeContact && (
                                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                                        <span className="text-slate-500">
                                                            Rel: <strong className="text-slate-700">{relativeContact.name}</strong>
                                                        </span>
                                                        {relativeContact.phone && (
                                                            <a
                                                                href={`tel:${relativeContact.phone}`}
                                                                className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-blue-700"
                                                            >
                                                                <Phone className="w-3 h-3 text-slate-400" /> {relativeContact.phone}
                                                            </a>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* Active Staff & Shift Timing */}
                                        <div className="pt-1.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                                            <div>
                                                <span className="text-[10px] uppercase font-bold text-slate-400 block">Assigned Nurse</span>
                                                {latestShift?.staff ? (
                                                    <span className="font-bold text-slate-900">
                                                        {latestShift.staff.name}
                                                        {latestShift.staff.district ? ` (${latestShift.staff.district})` : ''}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-400 italic">No staff</span>
                                                )}
                                            </div>
                                            <div className="text-right">
                                                <span className="inline-block rounded-lg bg-white border border-slate-200 px-2 py-0.5 font-bold text-slate-700 text-[11px]">
                                                    {latestShift?.duty_days_display || `${latestShift?.duty_days_count ?? 1} days`}
                                                </span>
                                            </div>
                                        </div>

                                        {latestShift && (
                                            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-600">
                                                <span><strong>In:</strong> {formatDate(latestShift.duty_in_at)}</span>
                                                <span>
                                                    <strong>Out:</strong>{' '}
                                                    {latestShift.duty_out_at ? formatDate(latestShift.duty_out_at) : <span className="text-emerald-700 font-bold">Ongoing</span>}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Financial Summary Strip */}
                                    <div className="grid grid-cols-3 gap-2 text-center">
                                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-2">
                                            <span className="text-[10px] font-bold text-slate-500 uppercase block">Office Fee</span>
                                            <span className="text-xs font-black text-slate-900">{formatCurrency(officeCharge)}</span>
                                        </div>
                                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-2">
                                            <span className="text-[10px] font-bold text-slate-500 uppercase block">Customer</span>
                                            <span className="text-xs font-black text-slate-900 block">{formatCurrency(custPaid)}</span>
                                            <span className={`text-[10px] font-bold ${custDue > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                                                {custDue > 0 ? `Due ${formatCurrency(custDue)}` : 'Settled'}
                                            </span>
                                        </div>
                                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-2">
                                            <span className="text-[10px] font-bold text-slate-500 uppercase block">Staff Sal</span>
                                            <span className="text-xs font-black text-slate-900 block">{formatCurrency(staffSalary)}</span>
                                            <span className={`text-[10px] font-bold ${staffDue > 0 ? 'text-rose-700' : 'text-slate-500'}`}>
                                                {staffDue > 0 ? `Due ${formatCurrency(staffDue)}` : `Paid ${formatCurrency(staffPaid)}`}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Mobile Action Toolbar */}
                                    <div className="grid grid-cols-4 gap-1.5 pt-1">
                                        <button
                                            type="button"
                                            onClick={() => openEditBooking(b)}
                                            className="flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors"
                                        >
                                            <Edit3 className="w-3.5 h-3.5" /> Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => openAddShift(b)}
                                            className="flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors"
                                        >
                                            <UserPlus className="w-3.5 h-3.5" /> Shift
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => openPayment(b)}
                                            className="flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs transition-colors"
                                        >
                                            <CreditCard className="w-3.5 h-3.5" /> Pay
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => toggleRow(b.id)}
                                            className={`flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl font-bold text-xs transition-colors border ${
                                                isExpanded
                                                    ? 'bg-slate-900 border-slate-900 text-white'
                                                    : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-700'
                                            }`}
                                        >
                                            <span>{shifts.length > 1 ? `(${shifts.length})` : 'More'}</span>
                                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                        </button>
                                    </div>

                                    {/* Mobile Expanded Shifts & Accounting */}
                                    {isExpanded && (
                                        <div className="pt-3 mt-1 border-t border-slate-200 space-y-3">
                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <h4 className="text-xs font-bold text-slate-900 flex items-center">
                                                        <Layers className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
                                                        Shift History ({shifts.length})
                                                    </h4>
                                                    <button
                                                        type="button"
                                                        onClick={() => openAddShift(b)}
                                                        className="text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg"
                                                    >
                                                        + New Shift
                                                    </button>
                                                </div>
                                                <div className="space-y-2">
                                                    {shifts.map((shift, sIdx) => (
                                                        <div key={shift.id || sIdx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                                                            <div className="flex items-center justify-between gap-2 font-bold text-slate-900">
                                                                <span>#{sIdx + 1}: {shift.staff?.name || 'Staff'}</span>
                                                                <Badge variant={shift.shift_status === 'active' ? 'success' : 'secondary'}>
                                                                    {shift.duty_days_display || shift.shift_status}
                                                                </Badge>
                                                            </div>
                                                            <p className="text-[11px] text-slate-600">
                                                                In: {formatDate(shift.duty_in_at)} &bull; Out: {shift.duty_out_at ? formatDate(shift.duty_out_at) : 'Ongoing'}
                                                            </p>
                                                            <div className="pt-1.5 flex items-center justify-between border-t border-slate-200/70">
                                                                <span className="font-bold text-slate-900">Salary: {formatCurrency(shift.shift_salary)}</span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openEditShift(shift)}
                                                                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1"
                                                                >
                                                                    <Edit3 className="w-3 h-3" /> Edit / Close
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <h4 className="text-xs font-bold text-slate-900 flex items-center">
                                                        <ReceiptText className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
                                                        Accounting ({billing.ledger_entries?.length || 0})
                                                    </h4>
                                                    <button
                                                        type="button"
                                                        onClick={() => openPayment(b)}
                                                        className="text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg"
                                                    >
                                                        + Record Entry
                                                    </button>
                                                </div>
                                                <div className="space-y-1.5">
                                                    {(billing.ledger_entries || []).map((entry) => (
                                                        <div key={entry.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                                                            <div className="min-w-0 pr-2">
                                                                <span className="font-bold text-slate-800 block truncate">{entry.entry_type.replaceAll('_', ' ')}</span>
                                                                <span className="text-[11px] text-slate-500">
                                                                    {formatDate(entry.transaction_date)} &bull; {entry.payment_method}
                                                                    {entry.staff ? ` • ${entry.staff.name}` : ''}
                                                                </span>
                                                            </div>
                                                            <span className={`font-black shrink-0 ${entry.flow_type === 'CREDIT' ? 'text-emerald-700' : 'text-rose-700'}`}>
                                                                {entry.flow_type === 'CREDIT' ? '+' : '-'}{formatCurrency(entry.amount)}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        );
                    })
                )}
            </div>

            {/* PRIMARY LEDGER TABLE (Desktop & Print) */}
            <Card className="hidden lg:block print:block overflow-hidden print:overflow-visible print:border-0 print:shadow-none print:rounded-none">
                <div className="overflow-x-auto print:overflow-visible">
                    <table className="w-full text-left border-collapse text-xs print-register-table">
                        <thead className="bg-slate-100 text-slate-700 text-[11px] uppercase tracking-wider font-bold border-b border-slate-200">
                            <tr>
                                <th className="py-3.5 px-3">Date / Code</th>
                                <th className="py-3.5 px-3">Hospital / Home &amp; Ward</th>
                                <th className="py-3.5 px-3">Patient &amp; Bystander</th>
                                <th className="py-3.5 px-3">Assigned Staff</th>
                                <th className="py-3.5 px-3">Duty In / Out</th>
                                <th className="py-3.5 px-3 text-center">Days</th>
                                <th className="py-3.5 px-3 text-right">Office Fee</th>
                                <th className="py-3.5 px-3 text-right">Customer (Paid/Due)</th>
                                <th className="py-3.5 px-3 text-right">Staff (Paid/Due)</th>
                                <th className="py-3.5 px-3 text-center print:hidden">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                            {bookings.length === 0 ? (
                                <tr>
                                    <td colSpan="10" className="py-14 text-center text-slate-400">
                                        No duty records found for the selected filter. Click <strong>New Duty Booking</strong> to add one.
                                    </td>
                                </tr>
                            ) : (
                                bookings.map((b) => {
                                    const { primaryContact, relativeContact } = resolveBookingContacts(b);
                                    const shifts = b.shifts || [];
                                    const latestShift = shifts[shifts.length - 1];
                                    const isExpanded = !!expandedRows[b.id];

                                    const billing = b.billing || {};
                                    const officeCharge = Number(billing.office_charge || 0);
                                    const custTotal = Number(billing.total_customer_charge || 0);
                                    const custPaid = Number(billing.customer_paid_total || 0);
                                    const custDue = Math.max(0, custTotal - custPaid);
                                    const staffSalary = Number(billing.total_staff_salary || 0);
                                    const staffPaid = Number(billing.staff_paid_total || 0);
                                    const staffDue = Math.max(0, staffSalary - staffPaid);

                                    return (
                                        <React.Fragment key={b.id}>
                                            <tr className="bg-white hover:bg-slate-50/80 transition-colors">
                                                {/* Date & Code */}
                                                <td className="py-3 px-3 align-top whitespace-nowrap">
                                                    <span className="font-bold text-slate-900 block">{formatDate(b.duty_start_date)}</span>
                                                    <span className="text-[10px] text-slate-500 font-mono block">{b.booking_code}</span>
                                                    <div className="mt-1 flex items-center gap-1">
                                                        <Badge variant={b.status === 'active' ? 'success' : b.status === 'completed' ? 'secondary' : 'destructive'}>
                                                            {b.status}
                                                        </Badge>
                                                        {b.care_of && (
                                                            <span className="text-[10px] text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                                                                C/O: {b.care_of}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Hospital / Home & Ward */}
                                                <td className="py-3 px-3 align-top">
                                                    <div className="flex items-start space-x-1.5">
                                                        {b.service_type === 'home_care' ? (
                                                            <Home className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                                                        ) : (
                                                            <Hospital className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                                                        )}
                                                        <div>
                                                            <p className="font-bold text-slate-900 leading-tight">{b.location_name}</p>
                                                            {b.ward && (
                                                                <span className="text-[10px] text-slate-600 font-semibold bg-slate-100 px-1.5 py-0.5 rounded mt-1 inline-block">
                                                                    {b.ward}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Patient & Bystander Contacts */}
                                                <td className="py-3 px-3 align-top">
                                                    <div className="flex items-center space-x-1.5 flex-wrap">
                                                        <span className="font-extrabold text-slate-900">{b.patient?.name}</span>
                                                        {b.patient?.age && <span className="text-[10px] text-slate-500">({b.patient.age}y)</span>}
                                                        {b.patient?.weight && <span className="text-[10px] text-slate-500">{b.patient.weight} kg</span>}
                                                        <span className="text-[9px] px-1 rounded uppercase font-bold bg-slate-100 text-slate-600">
                                                            {b.patient?.gender?.[0] || 'M'}
                                                        </span>
                                                    </div>
                                                    {primaryContact && (
                                                        <div className="mt-1 text-[11px] text-slate-600">
                                                            <span>{primaryContact.name} ({primaryContact.relationship}): </span>
                                                            <a
                                                                href={`tel:${primaryContact.phone}`}
                                                                className="font-semibold text-slate-800 hover:text-blue-600 hover:underline inline-flex items-center"
                                                            >
                                                                <Phone className="w-2.5 h-2.5 mr-0.5 text-slate-400" /> {primaryContact.phone}
                                                            </a>
                                                            {primaryContact.alternate_phone && (
                                                                <span className="block text-[10px] text-slate-400">Alt: {primaryContact.alternate_phone}</span>
                                                            )}
                                                            {relativeContact && (
                                                                <span className="block text-[10px] text-slate-500 mt-0.5">
                                                                    Rel: {relativeContact.name}
                                                                    {relativeContact.phone ? ` • ${relativeContact.phone}` : ''}
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}
                                                </td>

                                                {/* Assigned Staff */}
                                                <td className="py-3 px-3 align-top">
                                                    {latestShift?.staff ? (
                                                        <div>
                                                            <p className="font-bold text-slate-900">{latestShift.staff.name}</p>
                                                            <p className="text-[10px] text-slate-500">
                                                                {latestShift.staff.district || 'Staff'} &bull; {latestShift.staff.phone}
                                                            </p>
                                                            {shifts.length > 1 && (
                                                                <button
                                                                    onClick={() => toggleRow(b.id)}
                                                                    className="mt-1 text-[10px] font-bold text-slate-600 hover:text-slate-900 flex items-center print:hidden"
                                                                >
                                                                    <span>+{shifts.length - 1} previous shifts</span>
                                                                    {isExpanded ? <ChevronUp className="w-3 h-3 ml-0.5" /> : <ChevronDown className="w-3 h-3 ml-0.5" />}
                                                                </button>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-400 italic">No staff</span>
                                                    )}
                                                </td>

                                                {/* Duty In / Out */}
                                                <td className="py-3 px-3 align-top text-[11px] whitespace-nowrap print:whitespace-normal">
                                                    {latestShift ? (
                                                        <div className="space-y-0.5">
                                                            <p className="text-slate-700">
                                                                <strong>In:</strong> {formatDate(latestShift.duty_in_at)}
                                                            </p>
                                                            <p className="text-slate-600">
                                                                <strong>Out:</strong> {latestShift.duty_out_at ? formatDate(latestShift.duty_out_at) : <span className="text-emerald-700 font-bold">Ongoing</span>}
                                                            </p>
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-400">-</span>
                                                    )}
                                                </td>

                                                {/* Days */}
                                                <td className="py-3 px-3 align-top text-center font-bold text-slate-800 whitespace-nowrap">
                                                    {latestShift?.duty_days_display || `${latestShift?.duty_days_count ?? 1} days`}
                                                </td>

                                                {/* Office Fee */}
                                                <td className="py-3 px-3 align-top text-right font-bold text-slate-900 whitespace-nowrap">
                                                    {formatCurrency(officeCharge)}
                                                </td>

                                                {/* Customer Paid / Due */}
                                                <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                                                    <span className="font-bold text-slate-900 block">{formatCurrency(custPaid)}</span>
                                                    {custDue > 0 ? (
                                                        <span className="text-[10px] font-bold text-amber-700 block">Due {formatCurrency(custDue)}</span>
                                                    ) : (
                                                        <span className="text-[10px] font-semibold text-emerald-700 block">Settled</span>
                                                    )}
                                                </td>

                                                {/* Staff Paid / Due */}
                                                <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                                                    <span className="font-bold text-slate-900 block">{formatCurrency(staffSalary)}</span>
                                                    {staffDue > 0 ? (
                                                        <span className="text-[10px] font-bold text-rose-700 block">Due {formatCurrency(staffDue)}</span>
                                                    ) : (
                                                        <span className="text-[10px] font-semibold text-slate-500 block">Paid {formatCurrency(staffPaid)}</span>
                                                    )}
                                                </td>

                                                {/* Actions */}
                                                <td className="py-3 px-3 align-top text-center print:hidden">
                                                    <div className="flex items-center justify-center gap-1">
                                                        <button
                                                            onClick={() => openEditBooking(b)}
                                                            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition-colors"
                                                            title="Edit Booking / Change Status"
                                                        >
                                                            <Edit3 className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            onClick={() => openAddShift(b)}
                                                            className="px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center"
                                                            title="Add Staff Shift Handover"
                                                        >
                                                            <UserPlus className="w-3 h-3 mr-0.5" /> Shift
                                                        </button>
                                                        <button
                                                            onClick={() => openPayment(b)}
                                                            className="px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 font-bold text-[10px] flex items-center"
                                                            title="Record Payment / Salary Payout"
                                                        >
                                                            <CreditCard className="w-3 h-3 mr-0.5" /> Pay
                                                        </button>
                                                        <button
                                                            onClick={() => toggleRow(b.id)}
                                                            className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
                                                            title="View Shifts & Ledger Details"
                                                        >
                                                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>

                                            {/* EXPANDED DETAILS: SHIFTS TIMELINE & LEDGER ENTRIES */}
                                            {isExpanded && (
                                                <tr className="bg-slate-50/90 border-b-2 border-slate-200">
                                                    <td colSpan="10" className="p-4">
                                                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                                                            {/* Shifts */}
                                                            <div className="lg:col-span-7 bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                                                                <div className="flex items-center justify-between border-b pb-2">
                                                                    <h4 className="text-xs font-bold text-slate-900 flex items-center">
                                                                        <Layers className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
                                                                        Shift Handover History ({shifts.length})
                                                                    </h4>
                                                                    <button
                                                                        onClick={() => openAddShift(b)}
                                                                        className="text-xs font-bold text-slate-700 hover:text-slate-900 hover:underline"
                                                                    >
                                                                        + Assign Replacement Nurse
                                                                    </button>
                                                                </div>
                                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                                    {shifts.map((shift, sIdx) => (
                                                                        <div key={shift.id || sIdx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                                                                            <div className="flex items-center justify-between font-bold text-slate-900">
                                                                                <span>#{sIdx + 1}: {shift.staff?.name || 'Staff'}</span>
                                                                                <Badge variant={shift.shift_status === 'active' ? 'success' : 'secondary'}>
                                                                                    {shift.duty_days_display || shift.shift_status}
                                                                                </Badge>
                                                                            </div>
                                                                            <p className="text-[11px] text-slate-500">{shift.staff?.district || 'District'} &bull; {shift.staff?.phone}</p>
                                                                            <p className="text-[10px] text-slate-600">In: {formatDate(shift.duty_in_at)}</p>
                                                                            <p className="text-[10px] text-slate-600">Out: {shift.duty_out_at ? formatDate(shift.duty_out_at) : 'Ongoing'}</p>
                                                                            <div className="pt-1.5 flex items-center justify-between border-t border-slate-200/70">
                                                                                <span className="font-bold text-slate-900">Salary: {formatCurrency(shift.shift_salary)}</span>
                                                                                <button
                                                                                    onClick={() => openEditShift(shift)}
                                                                                    className="text-[10px] font-bold text-slate-700 hover:text-slate-900 hover:underline flex items-center"
                                                                                >
                                                                                    <Edit3 className="w-3 h-3 mr-0.5" /> Edit / Close
                                                                                </button>
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>

                                                            {/* Ledger Entries */}
                                                            <div className="lg:col-span-5 bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                                                                <div className="flex items-center justify-between border-b pb-2">
                                                                    <h4 className="text-xs font-bold text-slate-900 flex items-center">
                                                                        <ReceiptText className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
                                                                        Accounting Entries ({billing.ledger_entries?.length || 0})
                                                                    </h4>
                                                                    <button
                                                                        onClick={() => openPayment(b)}
                                                                        className="text-xs font-bold text-slate-700 hover:text-slate-900 hover:underline"
                                                                    >
                                                                        + Record Entry
                                                                    </button>
                                                                </div>
                                                                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                                                                    {(billing.ledger_entries || []).map((entry) => (
                                                                        <div key={entry.id} className="flex items-center justify-between text-[11px] p-2 rounded-lg bg-slate-50 border border-slate-100">
                                                                            <div>
                                                                                <span className="font-bold text-slate-800 block">{entry.entry_type.replaceAll('_', ' ')}</span>
                                                                                <span className="text-[10px] text-slate-500">
                                                                                    {formatDate(entry.transaction_date)} &bull; {entry.payment_method}
                                                                                    {entry.staff ? ` • ${entry.staff.name}` : ''}
                                                                                </span>
                                                                            </div>
                                                                            <span className={`font-black ${entry.flow_type === 'CREDIT' ? 'text-emerald-700' : 'text-rose-700'}`}>
                                                                                {entry.flow_type === 'CREDIT' ? '+' : '-'}{formatCurrency(entry.amount)}
                                                                            </span>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    );
                                })
                            )}
                        </tbody>
                        {bookings.length > 0 && (
                            <tfoot className="hidden print:table-footer-group">
                                <tr>
                                    <td colSpan="6" className="text-right uppercase">
                                        Register Totals ({bookings.length} Cases):
                                    </td>
                                    <td className="text-right whitespace-nowrap">{formatCurrency(summary.office_charge_total)}</td>
                                    <td className="text-right whitespace-nowrap">
                                        <span className="block">Paid: {formatCurrency(summary.customer_paid_total)}</span>
                                        <span className="block text-amber-700">Due: {formatCurrency(summary.customer_due_total)}</span>
                                    </td>
                                    <td className="text-right whitespace-nowrap">
                                        <span className="block">Sal: {formatCurrency(summary.staff_salary_total)}</span>
                                        <span className="block text-rose-700">Due: {formatCurrency(summary.staff_due_total)}</span>
                                    </td>
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
            </Card>

            {/* MODAL: NEW DUTY BOOKING */}
            <Dialog
                open={isNewBookingOpen}
                onClose={() => setIsNewBookingOpen(false)}
                title="Create New Duty Booking"
                description="Register patient, bystander contact, nurse shift, and office package charges."
                maxWidth="max-w-2xl"
            >
                <form onSubmit={handleCreateBooking} className="space-y-4">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">1. Patient Details</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div>
                                <Label>Patient Name *</Label>
                                <Input required value={newBookingForm.data.patient_name} onChange={(e) => newBookingForm.setData('patient_name', e.target.value)} placeholder="Patient Full Name" />
                            </div>
                            <div>
                                <Label>Gender *</Label>
                                <Select value={newBookingForm.data.patient_gender} onChange={(e) => newBookingForm.setData('patient_gender', e.target.value)}>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                    <option value="other">Other</option>
                                </Select>
                            </div>
                            <div>
                                <Label>Age</Label>
                                <Input type="number" value={newBookingForm.data.patient_age} onChange={(e) => newBookingForm.setData('patient_age', e.target.value)} placeholder="Age (years)" />
                            </div>
                            <div>
                                <Label>Weight (kg)</Label>
                                <Input type="number" step="0.1" min="1" max="500" value={newBookingForm.data.patient_weight} onChange={(e) => newBookingForm.setData('patient_weight', e.target.value)} placeholder="e.g. 65" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">2. Bystander / Customer Contacts</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                                <Label>Bystander Name *</Label>
                                <Input required value={newBookingForm.data.bystander_name} onChange={(e) => newBookingForm.setData('bystander_name', e.target.value)} placeholder="Primary contact" />
                            </div>
                            <div>
                                <Label>Mobile Number *</Label>
                                <Input type="tel" required value={newBookingForm.data.bystander_phone} onChange={(e) => newBookingForm.setData('bystander_phone', e.target.value)} placeholder="10 digits" />
                            </div>
                            <div>
                                <Label>Alternate Phone</Label>
                                <Input type="tel" value={newBookingForm.data.bystander_alt_phone} onChange={(e) => newBookingForm.setData('bystander_alt_phone', e.target.value)} placeholder="Secondary phone" />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <div>
                                <Label>Relative Name</Label>
                                <Input value={newBookingForm.data.relative_name} onChange={(e) => newBookingForm.setData('relative_name', e.target.value)} placeholder="Optional relative / family name" />
                            </div>
                            <div>
                                <Label>Relative Phone</Label>
                                <Input type="tel" value={newBookingForm.data.relative_phone} onChange={(e) => newBookingForm.setData('relative_phone', e.target.value)} placeholder="Relative 10-digit phone" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">3. Location &amp; Duty Details</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                                <Label>Care Type *</Label>
                                <Select value={newBookingForm.data.service_type} onChange={(e) => newBookingForm.setData('service_type', e.target.value)}>
                                    <option value="hospital_duty">Hospital Duty</option>
                                    <option value="home_care">Home Care</option>
                                    <option value="delivery_care">Delivery Care</option>
                                    <option value="ambulance">Ambulance Service</option>
                                </Select>
                            </div>
                            <div>
                                <Label>Hospital / Address *</Label>
                                <Input required value={newBookingForm.data.location_name} onChange={(e) => newBookingForm.setData('location_name', e.target.value)} placeholder="GMC Kalamassery / Home Vyttila" />
                            </div>
                            <div>
                                <Label>Ward / Room</Label>
                                <Input value={newBookingForm.data.ward} onChange={(e) => newBookingForm.setData('ward', e.target.value)} placeholder="ICU, B Ward, Bed-ridden" />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label>C/O (Referrer)</Label>
                                <Input value={newBookingForm.data.care_of} onChange={(e) => newBookingForm.setData('care_of', e.target.value)} placeholder="e.g. manu f ward" />
                            </div>
                            <div>
                                <Label>Start Date *</Label>
                                <Input type="date" required value={newBookingForm.data.duty_start_date} onChange={(e) => newBookingForm.setData('duty_start_date', e.target.value)} />
                            </div>
                        </div>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">4. Nurse Assignment &amp; Accounting</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label>Assign Staff Nurse *</Label>
                                <Select value={newBookingForm.data.staff_id} onChange={(e) => newBookingForm.setData('staff_id', e.target.value)}>
                                    {staffList.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name} ({s.district || 'Nurse'}) - {s.phone}
                                        </option>
                                    ))}
                                </Select>
                            </div>
                            <div>
                                <Label>Duty Days *</Label>
                                <Input
                                    type="number"
                                    step="0.5"
                                    min="0.5"
                                    required
                                    value={newBookingForm.data.duty_days_count}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        const n = Number(val);
                                        newBookingForm.setData({
                                            ...newBookingForm.data,
                                            duty_days_count: val,
                                            duty_days_display: !Number.isNaN(n) && n > 0 ? formatDaysLabel(n) : newBookingForm.data.duty_days_display,
                                            package_duration_days:
                                                !Number.isNaN(n) && n > 0
                                                    ? String(Math.max(1, Math.round(n)))
                                                    : newBookingForm.data.package_duration_days,
                                        });
                                    }}
                                    placeholder="e.g. 28, 15, 2"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                            <div>
                                <Label>Total Bill (₹) *</Label>
                                <Input type="number" required value={newBookingForm.data.total_customer_charge} onChange={(e) => newBookingForm.setData('total_customer_charge', e.target.value)} className="font-bold" />
                            </div>
                            <div>
                                <Label>Office Fee (₹) *</Label>
                                <Input type="number" required value={newBookingForm.data.office_charge} onChange={(e) => newBookingForm.setData('office_charge', e.target.value)} className="font-bold text-emerald-700" />
                            </div>
                            <div>
                                <Label>Cust. Adv (₹)</Label>
                                <Input type="number" value={newBookingForm.data.customer_advance_paid} onChange={(e) => newBookingForm.setData('customer_advance_paid', e.target.value)} className="font-bold text-blue-700" />
                            </div>
                            <div>
                                <Label>Staff Sal (₹) *</Label>
                                <Input type="number" required value={newBookingForm.data.shift_salary} onChange={(e) => newBookingForm.setData('shift_salary', e.target.value)} className="font-bold text-purple-700" />
                            </div>
                            <div>
                                <Label>Staff Adv (₹)</Label>
                                <Input type="number" value={newBookingForm.data.staff_advance_paid} onChange={(e) => newBookingForm.setData('staff_advance_paid', e.target.value)} />
                            </div>
                        </div>
                    </div>

                    <Button type="submit" disabled={newBookingForm.processing} className="w-full h-10">
                        {newBookingForm.processing ? 'Saving...' : 'Save & Record in Ledger'}
                    </Button>
                </form>
            </Dialog>

            {/* MODAL: EDIT BOOKING */}
            <Dialog
                open={isEditBookingOpen && !!activeBooking}
                onClose={() => setIsEditBookingOpen(false)}
                title={`Edit Booking ${activeBooking?.booking_code || ''}`}
                description="Update patient details, ward, contract billing, or mark duty as completed."
                maxWidth="max-w-2xl"
            >
                <form onSubmit={handleUpdateBooking} className="space-y-4">
                    <div className="rounded-xl bg-blue-50/80 border border-blue-200 px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-blue-900">
                            Booked Basis: {bookingBillBasis.plannedDays} {bookingBillBasis.plannedDays === 1 ? 'day' : 'days'} &bull; Before Bill: {formatCurrency(bookingBillBasis.beforeBill)}
                            {bookingBillBasis.dailyBillRate > 0 ? ` (${formatCurrency(Math.round(bookingBillBasis.dailyBillRate))}/day)` : ''}
                        </span>
                        <span className="font-bold text-emerald-700">
                            Already Paid: {formatCurrency(bookingBillBasis.alreadyPaid)}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div>
                            <Label>Patient Name *</Label>
                            <Input required value={editBookingForm.data.patient_name} onChange={(e) => editBookingForm.setData('patient_name', e.target.value)} />
                        </div>
                        <div>
                            <Label>Gender *</Label>
                            <Select value={editBookingForm.data.patient_gender} onChange={(e) => editBookingForm.setData('patient_gender', e.target.value)}>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                                <option value="other">Other</option>
                            </Select>
                        </div>
                        <div>
                            <Label>Age</Label>
                            <Input type="number" value={editBookingForm.data.patient_age} onChange={(e) => editBookingForm.setData('patient_age', e.target.value)} />
                        </div>
                        <div>
                            <Label>Weight (kg)</Label>
                            <Input type="number" step="0.1" min="1" max="500" value={editBookingForm.data.patient_weight} onChange={(e) => editBookingForm.setData('patient_weight', e.target.value)} placeholder="e.g. 65" />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <Label>Bystander Name *</Label>
                            <Input required value={editBookingForm.data.bystander_name} onChange={(e) => editBookingForm.setData('bystander_name', e.target.value)} />
                        </div>
                        <div>
                            <Label>Primary Phone *</Label>
                            <Input required value={editBookingForm.data.bystander_phone} onChange={(e) => editBookingForm.setData('bystander_phone', e.target.value)} />
                        </div>
                        <div>
                            <Label>Alternate Phone</Label>
                            <Input value={editBookingForm.data.bystander_alt_phone} onChange={(e) => editBookingForm.setData('bystander_alt_phone', e.target.value)} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <Label>Relative Name</Label>
                            <Input value={editBookingForm.data.relative_name} onChange={(e) => editBookingForm.setData('relative_name', e.target.value)} placeholder="Optional relative / family name" />
                        </div>
                        <div>
                            <Label>Relative Phone</Label>
                            <Input type="tel" value={editBookingForm.data.relative_phone} onChange={(e) => editBookingForm.setData('relative_phone', e.target.value)} placeholder="Relative 10-digit phone" />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <Label>Care Type *</Label>
                            <Select value={editBookingForm.data.service_type} onChange={(e) => editBookingForm.setData('service_type', e.target.value)}>
                                <option value="hospital_duty">Hospital Duty</option>
                                <option value="home_care">Home Care</option>
                                <option value="delivery_care">Delivery Care</option>
                                <option value="ambulance">Ambulance</option>
                            </Select>
                        </div>
                        <div>
                            <Label>Location / Hospital *</Label>
                            <Input required value={editBookingForm.data.location_name} onChange={(e) => editBookingForm.setData('location_name', e.target.value)} />
                        </div>
                        <div>
                            <Label>Ward / Room</Label>
                            <Input value={editBookingForm.data.ward} onChange={(e) => editBookingForm.setData('ward', e.target.value)} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <Label>Status *</Label>
                            <Select value={editBookingForm.data.status} onChange={(e) => handleEditBookingFieldChange('status', e.target.value)}>
                                <option value="active">Active</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                            </Select>
                        </div>
                        <div>
                            <Label>Start Date *</Label>
                            <Input
                                type="date"
                                required
                                value={editBookingForm.data.duty_start_date}
                                onChange={(e) => handleEditBookingFieldChange('duty_start_date', e.target.value)}
                            />
                        </div>
                        <div>
                            <Label>End / Close Date</Label>
                            <Input
                                type="date"
                                min={editBookingForm.data.duty_start_date || undefined}
                                value={editBookingForm.data.duty_end_date}
                                onChange={(e) => handleEditBookingFieldChange('duty_end_date', e.target.value)}
                            />
                            {actualBookingDays !== null && (
                                <p className="text-[11px] sm:text-[10px] text-blue-700 font-semibold mt-1">
                                    Actual Stay: {actualBookingDays} {actualBookingDays === 1 ? 'day' : 'days'}
                                </p>
                            )}
                            {editBookingForm.errors.duty_end_date && (
                                <p className="text-[11px] text-rose-600 font-semibold mt-1">{editBookingForm.errors.duty_end_date}</p>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <Label>Total Bill (₹) *</Label>
                            <Input
                                type="number"
                                min={bookingBillBasis.alreadyPaid}
                                required
                                value={editBookingForm.data.total_customer_charge}
                                onChange={(e) => editBookingForm.setData('total_customer_charge', e.target.value)}
                            />
                            <p className="text-[11px] sm:text-[10px] text-slate-500 mt-1">
                                Before: <span className="font-semibold text-slate-700">{formatCurrency(bookingBillBasis.beforeBill)}</span> &bull; Already Paid:{' '}
                                <span className="font-semibold text-emerald-700">{formatCurrency(bookingBillBasis.alreadyPaid)}</span>
                            </p>
                            {isBillClampedToPaid && (
                                <p className="text-[11px] sm:text-[10px] text-amber-700 font-semibold mt-0.5">
                                    Pro-rata ({actualBookingDays}d) is {formatCurrency(proRataBookingBill)} — locked at already paid {formatCurrency(bookingBillBasis.alreadyPaid)}.
                                </p>
                            )}
                            {(isBillBelowPaid || editBookingForm.errors.total_customer_charge) && (
                                <p className="text-[11px] text-rose-600 font-semibold mt-1">
                                    {editBookingForm.errors.total_customer_charge ||
                                        `Total bill cannot be less than already paid amount (${formatCurrency(bookingBillBasis.alreadyPaid)}).`}
                                </p>
                            )}
                        </div>
                        <div>
                            <Label>Office Fee (₹) *</Label>
                            <Input
                                type="number"
                                min="0"
                                required
                                value={editBookingForm.data.office_charge}
                                onChange={(e) => editBookingForm.setData('office_charge', e.target.value)}
                            />
                            <p className="text-[11px] sm:text-[10px] text-slate-500 mt-1">
                                Before: <span className="font-semibold text-slate-700">{formatCurrency(bookingBillBasis.beforeOfficeFee)}</span>
                            </p>
                        </div>
                    </div>

                    <div>
                        <Label>Remarks</Label>
                        <Textarea value={editBookingForm.data.remarks} onChange={(e) => editBookingForm.setData('remarks', e.target.value)} />
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-2">
                        <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            className="w-full sm:w-auto"
                            onClick={() => handleDeleteBooking(activeBooking)}
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete Booking
                        </Button>
                        <div className="grid grid-cols-2 sm:flex gap-2">
                            <Button type="button" variant="outline" onClick={() => setIsEditBookingOpen(false)} className="w-full sm:w-auto">
                                Cancel
                            </Button>
                            <Button type="submit" disabled={editBookingForm.processing || isBillBelowPaid} className="w-full sm:w-auto">
                                {editBookingForm.processing ? 'Saving...' : 'Update Booking'}
                            </Button>
                        </div>
                    </div>
                </form>
            </Dialog>

            {/* MODAL: ADD SHIFT HANDOVER */}
            <Dialog
                open={isAddShiftOpen && !!activeBooking}
                onClose={() => setIsAddShiftOpen(false)}
                title="Add Staff Shift Handover"
                description={`Assign replacement nurse for ${activeBooking?.patient?.name} (${activeBooking?.location_name}).`}
            >
                <form onSubmit={handleAddShift} className="space-y-4">
                    {handoverPrevShift && (
                        <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-semibold text-slate-800">
                                    Before Basis: {handoverPrevShift.staff?.name || 'Nurse'} &bull; {handoverPrevBasis.days}{' '}
                                    {handoverPrevBasis.days === 1 ? 'day' : 'days'} &bull; {formatCurrency(handoverPrevBasis.salary)}
                                </span>
                                {handoverPrevBasis.dailyRate > 0 && (
                                    <span className="font-bold text-slate-700">
                                        Rate: {formatCurrency(Math.round(handoverPrevBasis.dailyRate))}/day
                                    </span>
                                )}
                            </div>
                            {addShiftForm.data.close_previous_shift &&
                                handoverPrevShift.shift_status === 'active' &&
                                !handoverPrevShift.duty_out_at &&
                                handoverWorkedDays !== null && (
                                    <p className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 font-medium">
                                        Outgoing nurse adjusted: <strong>{handoverPrevShift.staff?.name}</strong> worked{' '}
                                        <strong>{formatDaysLabel(handoverWorkedDays)}</strong> &rarr; salary updates from{' '}
                                        <strong>{formatCurrency(handoverPrevBasis.salary)}</strong> to{' '}
                                        <strong>{formatCurrency(handoverPrevAdjustedSalary)}</strong>
                                    </p>
                                )}
                        </div>
                    )}

                    <div>
                        <Label>Select Replacement Nurse *</Label>
                        <Select value={addShiftForm.data.staff_id} onChange={(e) => addShiftForm.setData('staff_id', e.target.value)}>
                            {staffList.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name} ({s.district || 'Nurse'}) - {s.phone}
                                </option>
                            ))}
                        </Select>
                        {handoverPrevShift && (
                            <p className="text-[11px] sm:text-[10px] text-slate-500 mt-1">
                                Before Nurse: <span className="font-semibold text-slate-700">{handoverPrevShift.staff?.name || '-'}</span>
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <Label>Duty In Date *</Label>
                            <Input
                                type="date"
                                required
                                value={addShiftForm.data.duty_in_at}
                                onChange={(e) => handleAddShiftTimeChange('duty_in_at', e.target.value)}
                            />
                            {handoverPrevShift && (
                                <p className="text-[11px] sm:text-[10px] text-slate-500 mt-1">
                                    Before Duty In: <span className="font-semibold text-slate-700">{formatDate(handoverPrevShift.duty_in_at)}</span>
                                </p>
                            )}
                        </div>
                        <div>
                            <Label>Duty Out Date</Label>
                            <Input
                                type="date"
                                value={addShiftForm.data.duty_out_at}
                                onChange={(e) => handleAddShiftTimeChange('duty_out_at', e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <Label>Duty Days *</Label>
                            <Input
                                type="number"
                                step="0.5"
                                min="0.5"
                                required
                                value={addShiftForm.data.duty_days_count}
                                onChange={(e) => handleAddShiftDaysCountChange(e.target.value)}
                            />
                            {handoverPrevShift && (
                                <p className="text-[11px] sm:text-[10px] text-slate-500 mt-1">
                                    Before: <span className="font-semibold text-slate-700">{handoverPrevShift.duty_days_display || `${handoverPrevShift.duty_days_count ?? '-'} days`}</span>
                                </p>
                            )}
                        </div>
                        <div>
                            <Label>Staff Shift Salary (₹) *</Label>
                            <Input
                                type="number"
                                required
                                value={addShiftForm.data.shift_salary}
                                onChange={(e) => {
                                    setHandoverCustomized(true);
                                    addShiftForm.setData('shift_salary', e.target.value);
                                }}
                                className="font-bold text-slate-900"
                            />
                            {handoverPrevShift && (
                                <p className="text-[11px] sm:text-[10px] text-slate-500 mt-1">
                                    Before: <span className="font-semibold text-slate-700">{formatCurrency(handoverPrevShift.shift_salary)}</span>
                                </p>
                            )}
                        </div>
                        <div>
                            <Label>Advance Cash (₹)</Label>
                            <Input type="number" value={addShiftForm.data.staff_advance_paid} onChange={(e) => addShiftForm.setData('staff_advance_paid', e.target.value)} />
                        </div>
                    </div>

                    <label className="flex items-center space-x-2.5 py-1 text-xs text-slate-700 font-medium">
                        <input
                            type="checkbox"
                            checked={addShiftForm.data.close_previous_shift}
                            onChange={(e) => addShiftForm.setData('close_previous_shift', e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-blue-600"
                        />
                        <span>Automatically mark previous active nurse shift as Handed Over</span>
                    </label>

                    <Button type="submit" disabled={addShiftForm.processing} className="w-full">
                        {addShiftForm.processing ? 'Saving...' : 'Add Handover Shift'}
                    </Button>
                </form>
            </Dialog>

            {/* MODAL: EDIT / CLOSE SHIFT */}
            <Dialog
                open={isEditShiftOpen && !!activeShift}
                onClose={() => setIsEditShiftOpen(false)}
                title="Update / Complete Staff Shift"
                description="Changing Duty In or Out automatically recalculates Duty Days and Shift Salary from the original rate."
            >
                {activeShift && (
                    <form onSubmit={handleUpdateShift} className="space-y-4">
                        <div className="rounded-xl bg-blue-50/80 border border-blue-200 px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-blue-900">
                                Created Basis: {originalShiftDays} {originalShiftDays === 1 ? 'day' : 'days'} &bull; {formatCurrency(originalShiftSalary)}
                            </span>
                            {originalDailyRate > 0 && (
                                <span className="font-bold text-blue-700">
                                    Rate: {formatCurrency(Math.round(originalDailyRate))}/day
                                </span>
                            )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label>Nurse *</Label>
                                <Select value={editShiftForm.data.staff_id} onChange={(e) => editShiftForm.setData('staff_id', e.target.value)}>
                                    {staffList.map((s) => (
                                        <option key={s.id} value={s.id}>{s.name} ({s.district || 'Nurse'})</option>
                                    ))}
                                </Select>
                                <p className="text-[11px] sm:text-[10px] text-slate-500 mt-1">
                                    Before: <span className="font-semibold text-slate-700">{activeShift.staff?.name || '-'}</span>
                                </p>
                            </div>
                            <div>
                                <Label>Shift Status *</Label>
                                <Select value={editShiftForm.data.shift_status} onChange={(e) => editShiftForm.setData('shift_status', e.target.value)}>
                                    <option value="active">Active</option>
                                    <option value="handed_over">Handed Over</option>
                                    <option value="completed">Completed</option>
                                    <option value="cancelled">Cancelled</option>
                                </Select>
                                <p className="text-[11px] sm:text-[10px] text-slate-500 mt-1">
                                    Before: <span className="font-semibold text-slate-700 capitalize">{activeShift.shift_status}</span>
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label>Duty In Date *</Label>
                                <Input
                                    type="date"
                                    required
                                    value={editShiftForm.data.duty_in_at}
                                    onChange={(e) => handleEditShiftTimeChange('duty_in_at', e.target.value)}
                                />
                                <p className="text-[11px] sm:text-[10px] text-slate-500 mt-1">
                                    Before: <span className="font-semibold text-slate-700">{formatDate(activeShift.duty_in_at)}</span>
                                </p>
                            </div>
                            <div>
                                <Label>Duty Out Date</Label>
                                <Input
                                    type="date"
                                    value={editShiftForm.data.duty_out_at}
                                    onChange={(e) => handleEditShiftTimeChange('duty_out_at', e.target.value)}
                                />
                                <p className="text-[11px] sm:text-[10px] text-slate-500 mt-1">
                                    Before: <span className="font-semibold text-slate-700">{activeShift.duty_out_at ? formatDate(activeShift.duty_out_at) : 'Not set (Ongoing)'}</span>
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <Label>Duty Days *</Label>
                                <Input
                                    type="number"
                                    step="0.5"
                                    min="0.5"
                                    required
                                    value={editShiftForm.data.duty_days_count}
                                    onChange={(e) => handleEditShiftDaysChange(e.target.value)}
                                />
                                <p className="text-[11px] sm:text-[10px] text-slate-500 mt-1">
                                    Before: <span className="font-semibold text-slate-700">{activeShift.duty_days_display || `${activeShift.duty_days_count ?? '-'} days`}</span>
                                </p>
                            </div>
                            <div>
                                <Label>Shift Salary (₹) *</Label>
                                <Input
                                    type="number"
                                    required
                                    value={editShiftForm.data.shift_salary}
                                    onChange={(e) => editShiftForm.setData('shift_salary', e.target.value)}
                                    className="font-bold text-purple-700"
                                />
                                <p className="text-[11px] sm:text-[10px] text-slate-500 mt-1">
                                    Before: <span className="font-semibold text-slate-700">{formatCurrency(activeShift.shift_salary)}</span>
                                </p>
                            </div>
                        </div>

                        <div>
                            <Label>Handover Notes</Label>
                            <Input value={editShiftForm.data.handover_notes} onChange={(e) => editShiftForm.setData('handover_notes', e.target.value)} />
                            <p className="text-[11px] sm:text-[10px] text-slate-500 mt-1">
                                Before: <span className="font-semibold text-slate-700">{activeShift.handover_notes || '-'}</span>
                            </p>
                        </div>

                        <Button type="submit" disabled={editShiftForm.processing} className="w-full">
                            {editShiftForm.processing ? 'Updating...' : 'Save Shift Changes'}
                        </Button>
                    </form>
                )}
            </Dialog>

            {/* MODAL: RECORD PAYMENT */}
            <Dialog
                open={isPaymentOpen && !!activeBooking}
                onClose={() => setIsPaymentOpen(false)}
                title="Record Accounting Entry"
                description={`Case: ${activeBooking?.booking_code} • ${activeBooking?.patient?.name}`}
                maxWidth="max-w-md"
            >
                <form onSubmit={handleRecordPayment} className="space-y-4">
                    <div className="grid grid-cols-2 gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                        <div>
                            <span className="text-slate-500 block">Customer Due</span>
                            <span className="font-black text-sm text-amber-600">{formatCurrency(activeCustDue)}</span>
                            {activeCustDue > 0 && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        paymentForm.setData({
                                            ...paymentForm.data,
                                            entry_type: 'CUSTOMER_PAYMENT',
                                            amount: String(activeCustDue),
                                            staff_id: '',
                                        });
                                    }}
                                    className="mt-1.5 inline-block text-[11px] font-bold text-blue-700 bg-white border border-blue-200 px-2.5 py-1 rounded-lg hover:bg-blue-50"
                                >
                                    Fill Cust Due
                                </button>
                            )}
                        </div>
                        <div>
                            <span className="text-slate-500 block">Staff Salary Due</span>
                            <span className="font-black text-sm text-purple-700">{formatCurrency(activeStaffDue)}</span>
                            {activeStaffDue > 0 && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        const defaultStaffId = activeBooking?.shifts?.[activeBooking.shifts.length - 1]?.staff_id || '';
                                        paymentForm.setData({
                                            ...paymentForm.data,
                                            entry_type: 'STAFF_SALARY_PAYOUT',
                                            amount: String(activeStaffDue),
                                            staff_id: defaultStaffId,
                                        });
                                    }}
                                    className="mt-1.5 inline-block text-[11px] font-bold text-purple-700 bg-white border border-purple-200 px-2.5 py-1 rounded-lg hover:bg-purple-50"
                                >
                                    Fill Staff Due
                                </button>
                            )}
                        </div>
                    </div>

                    <div>
                        <Label>Transaction Type *</Label>
                        <Select
                            value={paymentForm.data.entry_type}
                            onChange={(e) => {
                                const nextType = e.target.value;
                                const isStaff = nextType.startsWith('STAFF') || nextType === 'FOOD_ALLOWANCE';
                                const defaultStaffId = activeBooking?.shifts?.[activeBooking.shifts.length - 1]?.staff_id || '';
                                paymentForm.setData({
                                    ...paymentForm.data,
                                    entry_type: nextType,
                                    staff_id: isStaff ? (paymentForm.data.staff_id || defaultStaffId) : '',
                                });
                            }}
                            className="font-semibold"
                        >
                            <option value="CUSTOMER_PAYMENT">Customer Balance Payment (Inflow +)</option>
                            <option value="CUSTOMER_ADVANCE">Customer Advance Payment (Inflow +)</option>
                            <option value="STAFF_ADVANCE">Staff Advance Cash (Outflow -)</option>
                            <option value="STAFF_SALARY_PAYOUT">Staff Salary Settlement / Closed (Outflow -)</option>
                            <option value="FOOD_ALLOWANCE">Food Allowance (Outflow -)</option>
                        </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label>Amount (₹) *</Label>
                            <Input type="number" required min="1" value={paymentForm.data.amount} onChange={(e) => paymentForm.setData('amount', e.target.value)} className="font-extrabold" placeholder="Rupees" />
                        </div>
                        <div>
                            <Label>Payment Method *</Label>
                            <Select value={paymentForm.data.payment_method} onChange={(e) => paymentForm.setData('payment_method', e.target.value)}>
                                <option value="CASH">Cash</option>
                                <option value="GPAY">Google Pay (GPay)</option>
                                <option value="BANK_TRANSFER">Bank Transfer / NEFT</option>
                                <option value="OTHER">Other</option>
                            </Select>
                        </div>
                    </div>

                    <div>
                        <Label>Transaction Date *</Label>
                        <Input type="date" required value={paymentForm.data.transaction_date} onChange={(e) => paymentForm.setData('transaction_date', e.target.value)} />
                    </div>

                    {(paymentForm.data.entry_type.startsWith('STAFF') || paymentForm.data.entry_type === 'FOOD_ALLOWANCE') && (
                        <div>
                            <Label>Select Staff Member</Label>
                            <Select value={paymentForm.data.staff_id} onChange={(e) => paymentForm.setData('staff_id', e.target.value)}>
                                <option value="">Choose Staff...</option>
                                {staffList.map((s) => (
                                    <option key={s.id} value={s.id}>{s.name} ({s.district || 'Nurse'})</option>
                                ))}
                            </Select>
                        </div>
                    )}

                    <div>
                        <Label>Note / Reference</Label>
                        <Input value={paymentForm.data.reference_note} onChange={(e) => paymentForm.setData('reference_note', e.target.value)} placeholder="e.g. GPay 8943795689, Full settlement" />
                    </div>

                    <Button type="submit" variant="success" disabled={paymentForm.processing} className="w-full">
                        {paymentForm.processing ? 'Recording...' : 'Record Transaction'}
                    </Button>
                </form>
            </Dialog>
        </AdminLayout>
    );
}
