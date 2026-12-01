<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AccountingLedgerEntry;
use App\Models\BillingAccount;
use App\Models\DutyShift;
use App\Models\Patient;
use App\Models\ServiceBooking;
use App\Models\ServiceInquiry;
use App\Models\Staff;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $activeBookingsCount = ServiceBooking::where('status', 'active')->count();
        $completedBookingsCount = ServiceBooking::where('status', 'completed')->count();
        $totalBookingsCount = ServiceBooking::count();
        $activeStaffCount = Staff::where('is_active', true)->count();
        $totalStaffCount = Staff::count();
        $totalPatientsCount = Patient::count();
        $newInquiriesCount = ServiceInquiry::where('status', 'new')->count();

        $financialSummary = BillingAccount::query()
            ->selectRaw('
                SUM(office_charge) as total_office_revenue,
                SUM(total_customer_charge) as total_customer_billing,
                SUM(customer_paid_total) as total_customer_paid,
                SUM(total_staff_salary) as total_staff_salary,
                SUM(staff_paid_total) as total_staff_paid
            ')
            ->first();

        $totalOfficeRevenue = (float) ($financialSummary->total_office_revenue ?? 0);
        $totalCustomerBilling = (float) ($financialSummary->total_customer_billing ?? 0);
        $totalCustomerPaid = (float) ($financialSummary->total_customer_paid ?? 0);
        $totalStaffSalary = (float) ($financialSummary->total_staff_salary ?? 0);
        $totalStaffPaid = (float) ($financialSummary->total_staff_paid ?? 0);

        $pendingCustomerReceivables = max(0, $totalCustomerBilling - $totalCustomerPaid);
        $pendingStaffPayables = max(0, $totalStaffSalary - $totalStaffPaid);
        $collectionRate = $totalCustomerBilling > 0 ? round(($totalCustomerPaid / $totalCustomerBilling) * 100, 1) : 100.0;

        // Ledger Cashflow & Payment Method Breakdown
        $totalInflow = (float) AccountingLedgerEntry::where('flow_type', 'CREDIT')->sum('amount');
        $totalOutflow = (float) AccountingLedgerEntry::where('flow_type', 'DEBIT')->sum('amount');

        $paymentMethods = AccountingLedgerEntry::query()
            ->select('payment_method', DB::raw('SUM(amount) as total_amount'), DB::raw('COUNT(*) as tx_count'))
            ->groupBy('payment_method')
            ->get()
            ->map(fn ($row) => [
                'method' => $row->payment_method,
                'total_amount' => (float) $row->total_amount,
                'tx_count' => (int) $row->tx_count,
            ]);

        // Monthly revenue & bookings breakdown (grouped by YYYY-MM)
        $monthlyRaw = ServiceBooking::query()
            ->leftJoin('billing_accounts', 'service_bookings.id', '=', 'billing_accounts.service_booking_id')
            ->selectRaw('
                substr(service_bookings.duty_start_date, 1, 7) as month_key,
                COUNT(service_bookings.id) as bookings_count,
                COALESCE(SUM(billing_accounts.office_charge), 0) as office_revenue,
                COALESCE(SUM(billing_accounts.total_customer_charge), 0) as customer_billed
            ')
            ->groupBy('month_key')
            ->orderBy('month_key')
            ->get()
            ->map(function ($row) {
                $label = $row->month_key;
                try {
                    $label = Carbon::createFromFormat('Y-m', $row->month_key)->format('M y');
                } catch (\Throwable) {
                    // keep raw key
                }

                return [
                    'month_key' => $row->month_key,
                    'label' => $label,
                    'bookings_count' => (int) $row->bookings_count,
                    'office_revenue' => (float) $row->office_revenue,
                    'customer_billed' => (float) $row->customer_billed,
                ];
            })
            ->values();

        // Service type breakdown
        $typeDistribution = ServiceBooking::query()
            ->select('service_type', DB::raw('count(*) as count'))
            ->groupBy('service_type')
            ->get()
            ->map(fn ($row) => [
                'service_type' => $row->service_type,
                'count' => (int) $row->count,
            ]);

        // Active duties right now
        $activeDuties = ServiceBooking::with(['patient.contacts', 'shifts.staff', 'billing'])
            ->where('status', 'active')
            ->latest('duty_start_date')
            ->limit(6)
            ->get();

        // Pending dues / financial alerts (bookings with unpaid customer or unpaid staff balance)
        $pendingBalanceAlerts = ServiceBooking::with(['patient.contacts', 'billing', 'shifts.staff'])
            ->whereHas('billing', function ($q) {
                $q->whereRaw('total_customer_charge > customer_paid_total')
                    ->orWhereRaw('total_staff_salary > staff_paid_total');
            })
            ->latest('duty_start_date')
            ->limit(6)
            ->get()
            ->map(function ($b) {
                $custDue = max(0, (float) ($b->billing->total_customer_charge - $b->billing->customer_paid_total));
                $staffDue = max(0, (float) ($b->billing->total_staff_salary - $b->billing->staff_paid_total));

                return [
                    'id' => $b->id,
                    'booking_code' => $b->booking_code,
                    'patient_name' => $b->patient?->name,
                    'location_name' => $b->location_name,
                    'phone' => $b->patient?->contacts?->first()?->phone,
                    'customer_due' => $custDue,
                    'staff_due' => $staffDue,
                ];
            });

        $recentBookings = ServiceBooking::with(['patient.contacts', 'shifts.staff', 'billing'])
            ->latest('duty_start_date')
            ->limit(6)
            ->get();

        $recentInquiries = ServiceInquiry::latest()
            ->limit(5)
            ->get();

        $activeShiftsCount = DutyShift::where('shift_status', 'active')->count();

        return Inertia::render('Admin/Dashboard', [
            'metrics' => [
                'active_bookings' => $activeBookingsCount,
                'completed_bookings' => $completedBookingsCount,
                'total_bookings' => $totalBookingsCount,
                'active_staff' => $activeStaffCount,
                'total_staff' => $totalStaffCount,
                'active_shifts' => $activeShiftsCount,
                'total_patients' => $totalPatientsCount,
                'new_inquiries' => $newInquiriesCount,
                'total_office_revenue' => $totalOfficeRevenue,
                'total_customer_billing' => $totalCustomerBilling,
                'total_customer_paid' => $totalCustomerPaid,
                'pending_customer_receivables' => $pendingCustomerReceivables,
                'total_staff_salary' => $totalStaffSalary,
                'total_staff_paid' => $totalStaffPaid,
                'pending_staff_payables' => $pendingStaffPayables,
                'collection_rate' => $collectionRate,
                'cashbook_inflow' => $totalInflow,
                'cashbook_outflow' => $totalOutflow,
                'cashbook_net' => $totalInflow - $totalOutflow,
            ],
            'monthly_trends' => $monthlyRaw,
            'type_distribution' => $typeDistribution,
            'payment_methods' => $paymentMethods,
            'active_duties' => $activeDuties,
            'pending_alerts' => $pendingBalanceAlerts,
            'recent_bookings' => $recentBookings,
            'recent_inquiries' => $recentInquiries,
        ]);
    }
}
