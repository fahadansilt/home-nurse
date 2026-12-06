<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AccountingLedgerEntry;
use App\Models\BillingAccount;
use App\Models\DutyShift;
use App\Models\Hospital;
use App\Models\Patient;
use App\Models\PatientContact;
use App\Models\ServiceBooking;
use App\Models\Staff;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LedgerController extends Controller
{
    /**
     * Display the main duty ledger matrix.
     */
    public function index(Request $request): Response
    {
        $month = $request->query('month', 'all');
        $serviceType = $request->query('type', 'all');
        $search = $request->query('search', '');
        $status = $request->query('status', 'all');

        $bookings = $this->filteredBookingsQuery($month, $serviceType, $search, $status)
            ->orderByDesc('duty_start_date')
            ->orderByDesc('id')
            ->get();

        $allStaff = Staff::where('is_active', true)->orderBy('name')->get();
        $allHospitals = Hospital::orderBy('name')->get();

        $totalOfficeCharges = $bookings->sum(fn ($b) => (float) ($b->billing->office_charge ?? 0));
        $totalCustomerBilling = $bookings->sum(fn ($b) => (float) ($b->billing->total_customer_charge ?? 0));
        $totalCustomerPaid = $bookings->sum(fn ($b) => (float) ($b->billing->customer_paid_total ?? 0));
        $totalStaffSalary = $bookings->sum(fn ($b) => (float) ($b->billing->total_staff_salary ?? 0));
        $totalStaffPaid = $bookings->sum(fn ($b) => (float) ($b->billing->staff_paid_total ?? 0));

        $availableMonths = ServiceBooking::query()
            ->selectRaw('DISTINCT substr(duty_start_date, 1, 7) as month_key')
            ->orderByDesc('month_key')
            ->pluck('month_key')
            ->filter()
            ->values();

        return Inertia::render('Admin/Ledger/Index', [
            'bookings' => $bookings,
            'availableMonths' => $availableMonths,
            'filters' => [
                'month' => $month,
                'type' => $serviceType,
                'search' => $search,
                'status' => $status,
            ],
            'summary' => [
                'total_bookings' => $bookings->count(),
                'office_charge_total' => $totalOfficeCharges,
                'customer_billing_total' => $totalCustomerBilling,
                'customer_paid_total' => $totalCustomerPaid,
                'customer_due_total' => max(0, $totalCustomerBilling - $totalCustomerPaid),
                'staff_salary_total' => $totalStaffSalary,
                'staff_paid_total' => $totalStaffPaid,
                'staff_due_total' => max(0, $totalStaffSalary - $totalStaffPaid),
            ],
            'staffList' => $allStaff,
            'hospitalsList' => $allHospitals,
        ]);
    }

    /**
     * Export filtered ledger records to CSV.
     */
    public function exportCsv(Request $request): StreamedResponse
    {
        $month = $request->query('month', 'all');
        $serviceType = $request->query('type', 'all');
        $search = $request->query('search', '');
        $status = $request->query('status', 'all');

        $bookings = $this->filteredBookingsQuery($month, $serviceType, $search, $status)
            ->orderByDesc('duty_start_date')
            ->get();

        $filename = 'karuthal-care-ledger-'.now()->format('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($bookings) {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, [
                'Booking Code',
                'Start Date',
                'Status',
                'Service Type',
                'C/O',
                'Location / Hospital',
                'Ward',
                'Patient Name',
                'Gender',
                'Age',
                'Bystander',
                'Phone',
                'Assigned Staff',
                'Staff Phone',
                'Duty Days',
                'Customer Charge',
                'Customer Paid',
                'Office Charge',
                'Staff Salary',
                'Staff Paid',
            ]);

            foreach ($bookings as $b) {
                $contact = $b->patient?->contacts?->first();
                $latestShift = $b->shifts?->last();
                $billing = $b->billing;

                fputcsv($handle, [
                    $b->booking_code,
                    $b->duty_start_date?->format('Y-m-d'),
                    $b->status,
                    $b->service_type,
                    $b->care_of ?? '',
                    $b->location_name,
                    $b->ward ?? '',
                    $b->patient?->name ?? '',
                    $b->patient?->gender ?? '',
                    $b->patient?->age ?? '',
                    $contact?->name ?? '',
                    $contact?->phone ?? '',
                    $latestShift?->staff?->name ?? '',
                    $latestShift?->staff?->phone ?? '',
                    $latestShift?->duty_days_display ?? '',
                    $billing?->total_customer_charge ?? 0,
                    $billing?->customer_paid_total ?? 0,
                    $billing?->office_charge ?? 0,
                    $billing?->total_staff_salary ?? 0,
                    $billing?->staff_paid_total ?? 0,
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * Store a new duty booking with patient, contact, shift, and billing.
     */
    public function storeBooking(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'patient_name' => ['required', 'string', 'max:255'],
            'patient_gender' => ['required', 'string', 'in:male,female,other'],
            'patient_age' => ['nullable', 'integer', 'min:0', 'max:130'],
            'patient_category' => ['nullable', 'string'],
            'bystander_name' => ['required', 'string', 'max:255'],
            'bystander_phone' => ['required', 'string', 'max:20'],
            'bystander_alt_phone' => ['nullable', 'string', 'max:20'],
            'relationship' => ['nullable', 'string'],
            'service_type' => ['required', 'string', 'in:hospital_duty,home_care,delivery_care,ambulance'],
            'location_name' => ['required', 'string', 'max:255'],
            'hospital_id' => ['nullable', 'exists:hospitals,id'],
            'ward' => ['nullable', 'string', 'max:255'],
            'care_of' => ['nullable', 'string', 'max:255'],
            'duty_start_date' => ['required', 'date'],
            'duty_end_date' => ['nullable', 'date'],
            'package_duration_days' => ['nullable', 'integer', 'min:1'],
            'staff_id' => ['required', 'exists:staff,id'],
            'duty_in_time' => ['nullable', 'string'],
            'duty_days_display' => ['nullable', 'string', 'max:100'],
            'duty_days_count' => ['nullable', 'numeric', 'min:0'],
            'shift_salary' => ['nullable', 'numeric', 'min:0'],
            'office_charge' => ['required', 'numeric', 'min:0'],
            'total_customer_charge' => ['required', 'numeric', 'min:0'],
            'customer_advance_paid' => ['nullable', 'numeric', 'min:0'],
            'staff_advance_paid' => ['nullable', 'numeric', 'min:0'],
            'remarks' => ['nullable', 'string'],
        ]);

        DB::transaction(function () use ($validated) {
            $patient = Patient::create([
                'name' => $validated['patient_name'],
                'gender' => $validated['patient_gender'],
                'age' => $validated['patient_age'] ?? null,
                'category' => $validated['patient_category'] ?? 'general_care',
                'city_area' => $validated['location_name'],
            ]);

            PatientContact::create([
                'patient_id' => $patient->id,
                'name' => $validated['bystander_name'],
                'relationship' => $validated['relationship'] ?? 'bystander',
                'phone' => preg_replace('/[^0-9]/', '', $validated['bystander_phone']),
                'alternate_phone' => ! empty($validated['bystander_alt_phone'])
                    ? preg_replace('/[^0-9]/', '', $validated['bystander_alt_phone'])
                    : null,
                'is_primary' => true,
            ]);

            $bookingCode = ServiceBooking::generateBookingCode($validated['duty_start_date']);

            $booking = ServiceBooking::create([
                'booking_code' => $bookingCode,
                'patient_id' => $patient->id,
                'service_type' => $validated['service_type'],
                'hospital_id' => $validated['hospital_id'] ?? null,
                'location_name' => $validated['location_name'],
                'ward' => $validated['ward'] ?? null,
                'care_of' => $validated['care_of'] ?? null,
                'duty_start_date' => $validated['duty_start_date'],
                'duty_end_date' => $validated['duty_end_date'] ?? null,
                'package_duration_days' => $validated['package_duration_days'] ?? 28,
                'status' => 'active',
                'remarks' => $validated['remarks'] ?? null,
            ]);

            $custPaid = (float) ($validated['customer_advance_paid'] ?? 0);
            $staffPaid = (float) ($validated['staff_advance_paid'] ?? 0);
            $shiftSalary = (float) ($validated['shift_salary'] ?? 0);

            $billing = BillingAccount::create([
                'service_booking_id' => $booking->id,
                'total_customer_charge' => $validated['total_customer_charge'],
                'office_charge' => $validated['office_charge'],
                'total_staff_salary' => $shiftSalary,
                'customer_paid_total' => $custPaid,
                'staff_paid_total' => $staffPaid,
                'billing_status' => $this->resolveBillingStatus(
                    (float) $validated['total_customer_charge'],
                    $custPaid,
                    $shiftSalary,
                    $staffPaid
                ),
            ]);

            if ((float) $validated['office_charge'] > 0) {
                AccountingLedgerEntry::create([
                    'billing_account_id' => $billing->id,
                    'service_booking_id' => $booking->id,
                    'entry_type' => 'OFFICE_COMMISSION',
                    'flow_type' => 'CREDIT',
                    'amount' => $validated['office_charge'],
                    'payment_method' => 'CASH',
                    'transaction_date' => $validated['duty_start_date'],
                    'reference_note' => 'Agency service fee booked',
                ]);
            }

            if ($custPaid > 0) {
                AccountingLedgerEntry::create([
                    'billing_account_id' => $billing->id,
                    'service_booking_id' => $booking->id,
                    'entry_type' => 'CUSTOMER_ADVANCE',
                    'flow_type' => 'CREDIT',
                    'amount' => $custPaid,
                    'payment_method' => 'CASH',
                    'transaction_date' => $validated['duty_start_date'],
                    'reference_note' => 'Customer advance receipt',
                ]);
            }

            $inTime = ! empty($validated['duty_in_time']) ? $validated['duty_in_time'] : '09:00:00';
            $dutyIn = Carbon::parse($validated['duty_start_date'].' '.$inTime);
            $dutyOut = ! empty($validated['duty_end_date']) ? Carbon::parse($validated['duty_end_date'].' 17:00:00') : null;

            $daysDisplay = $validated['duty_days_display'] ?? ($validated['package_duration_days'] ? $validated['package_duration_days'].' days' : '1 day');
            $daysCount = $validated['duty_days_count'] ?? $this->parseDaysFromDisplay($daysDisplay);

            $shift = DutyShift::create([
                'service_booking_id' => $booking->id,
                'staff_id' => $validated['staff_id'],
                'duty_in_at' => $dutyIn,
                'duty_out_at' => $dutyOut,
                'duty_days_display' => $daysDisplay,
                'duty_days_count' => $daysCount,
                'duty_context' => $validated['service_type'] === 'home_care' ? 'home' : 'hospital',
                'shift_status' => 'active',
                'shift_salary' => $shiftSalary,
                'handover_notes' => 'Initial duty shift',
            ]);

            if ($staffPaid > 0) {
                AccountingLedgerEntry::create([
                    'billing_account_id' => $billing->id,
                    'service_booking_id' => $booking->id,
                    'duty_shift_id' => $shift->id,
                    'staff_id' => $validated['staff_id'],
                    'entry_type' => 'STAFF_ADVANCE',
                    'flow_type' => 'DEBIT',
                    'amount' => $staffPaid,
                    'payment_method' => 'CASH',
                    'transaction_date' => $validated['duty_start_date'],
                    'reference_note' => 'Advance cash given to staff',
                ]);
            }
        });

        return redirect()->route('admin.ledger.index')->with('success', 'New duty booking created and recorded in the ledger!');
    }

    /**
     * Update an existing duty booking, patient, primary contact, and billing contract.
     */
    public function updateBooking(Request $request, ServiceBooking $booking): RedirectResponse
    {
        $validated = $request->validate([
            'patient_name' => ['required', 'string', 'max:255'],
            'patient_gender' => ['required', 'string', 'in:male,female,other'],
            'patient_age' => ['nullable', 'integer', 'min:0', 'max:130'],
            'bystander_name' => ['required', 'string', 'max:255'],
            'bystander_phone' => ['required', 'string', 'max:20'],
            'bystander_alt_phone' => ['nullable', 'string', 'max:20'],
            'service_type' => ['required', 'string', 'in:hospital_duty,home_care,delivery_care,ambulance'],
            'location_name' => ['required', 'string', 'max:255'],
            'hospital_id' => ['nullable', 'exists:hospitals,id'],
            'ward' => ['nullable', 'string', 'max:255'],
            'care_of' => ['nullable', 'string', 'max:255'],
            'duty_start_date' => ['required', 'date'],
            'duty_end_date' => ['nullable', 'date'],
            'status' => ['required', 'string', 'in:active,completed,cancelled'],
            'total_customer_charge' => ['required', 'numeric', 'min:0'],
            'office_charge' => ['required', 'numeric', 'min:0'],
            'remarks' => ['nullable', 'string', 'max:1000'],
        ]);

        DB::transaction(function () use ($validated, $booking) {
            if ($booking->patient) {
                $booking->patient->update([
                    'name' => $validated['patient_name'],
                    'gender' => $validated['patient_gender'],
                    'age' => $validated['patient_age'] ?? null,
                    'city_area' => $validated['location_name'],
                ]);

                $primaryContact = $booking->patient->contacts()->first();
                if ($primaryContact) {
                    $primaryContact->update([
                        'name' => $validated['bystander_name'],
                        'phone' => preg_replace('/[^0-9]/', '', $validated['bystander_phone']),
                        'alternate_phone' => ! empty($validated['bystander_alt_phone'])
                            ? preg_replace('/[^0-9]/', '', $validated['bystander_alt_phone'])
                            : null,
                    ]);
                } else {
                    PatientContact::create([
                        'patient_id' => $booking->patient->id,
                        'name' => $validated['bystander_name'],
                        'relationship' => 'bystander',
                        'phone' => preg_replace('/[^0-9]/', '', $validated['bystander_phone']),
                        'alternate_phone' => ! empty($validated['bystander_alt_phone'])
                            ? preg_replace('/[^0-9]/', '', $validated['bystander_alt_phone'])
                            : null,
                        'is_primary' => true,
                    ]);
                }
            }

            $booking->update([
                'service_type' => $validated['service_type'],
                'hospital_id' => $validated['hospital_id'] ?? null,
                'location_name' => $validated['location_name'],
                'ward' => $validated['ward'] ?? null,
                'care_of' => $validated['care_of'] ?? null,
                'duty_start_date' => $validated['duty_start_date'],
                'duty_end_date' => $validated['duty_end_date'] ?? null,
                'status' => $validated['status'],
                'remarks' => $validated['remarks'] ?? null,
            ]);

            if ($validated['status'] === 'completed') {
                $booking->shifts()->where('shift_status', 'active')->update([
                    'shift_status' => 'completed',
                    'duty_out_at' => DB::raw('COALESCE(duty_out_at, CURRENT_TIMESTAMP)'),
                ]);
            }

            $billing = $booking->billing;
            if ($billing) {
                $billing->update([
                    'total_customer_charge' => $validated['total_customer_charge'],
                    'office_charge' => $validated['office_charge'],
                    'billing_status' => $validated['status'] === 'cancelled'
                        ? 'cancelled'
                        : $this->resolveBillingStatus(
                            (float) $validated['total_customer_charge'],
                            (float) $billing->customer_paid_total,
                            (float) $billing->total_staff_salary,
                            (float) $billing->staff_paid_total
                        ),
                ]);
            }
        });

        return back()->with('success', "Booking {$booking->booking_code} updated successfully!");
    }

    /**
     * Delete an erroneous booking record.
     */
    public function destroyBooking(ServiceBooking $booking): RedirectResponse
    {
        $code = $booking->booking_code;
        $booking->delete();

        return redirect()->route('admin.ledger.index')->with('success', "Booking {$code} removed from the ledger.");
    }

    /**
     * Add a consecutive handover staff shift to an existing patient booking.
     */
    public function addShift(Request $request, ServiceBooking $booking): RedirectResponse
    {
        $validated = $request->validate([
            'staff_id' => ['required', 'exists:staff,id'],
            'duty_in_at' => ['required', 'date'],
            'duty_out_at' => ['nullable', 'date'],
            'duty_days_display' => ['nullable', 'string', 'max:100'],
            'duty_days_count' => ['nullable', 'numeric', 'min:0'],
            'shift_salary' => ['required', 'numeric', 'min:0'],
            'staff_advance_paid' => ['nullable', 'numeric', 'min:0'],
            'handover_notes' => ['nullable', 'string', 'max:500'],
            'close_previous_shift' => ['nullable', 'boolean'],
        ]);

        DB::transaction(function () use ($validated, $booking) {
            $dutyInAt = $this->normalizeShiftDateInput($validated['duty_in_at']);
            $dutyOutAt = ! empty($validated['duty_out_at']) ? $this->normalizeShiftDateInput($validated['duty_out_at']) : null;

            if ($validated['close_previous_shift'] ?? true) {
                $activeShifts = $booking->shifts()
                    ->where('shift_status', 'active')
                    ->get();

                foreach ($activeShifts as $prevShift) {
                    $hadOutTime = $prevShift->duty_out_at !== null;
                    $prevDutyOut = $hadOutTime
                        ? Carbon::parse($prevShift->duty_out_at)
                        : $dutyInAt;

                    $updates = [
                        'shift_status' => 'handed_over',
                        'duty_out_at' => $prevDutyOut,
                    ];

                    if (! $hadOutTime) {
                        $updates = array_merge(
                            $updates,
                            $this->recalculateShiftMetricsFromDates($prevShift, $prevDutyOut)
                        );
                    }

                    $prevShift->update($updates);
                }
            }

            $daysDisplay = $validated['duty_days_display'] ?? 'Duty';
            $daysCount = $validated['duty_days_count'] ?? $this->parseDaysFromDisplay($daysDisplay);

            $shift = DutyShift::create([
                'service_booking_id' => $booking->id,
                'staff_id' => $validated['staff_id'],
                'duty_in_at' => $dutyInAt,
                'duty_out_at' => $dutyOutAt,
                'duty_days_display' => $daysDisplay,
                'duty_days_count' => $daysCount,
                'duty_context' => $booking->service_type === 'home_care' ? 'home' : 'hospital',
                'shift_status' => $dutyOutAt ? 'completed' : 'active',
                'shift_salary' => $validated['shift_salary'],
                'handover_notes' => $validated['handover_notes'] ?? 'Shift handover',
            ]);

            $billing = $booking->billing;
            if ($billing) {
                $billing->total_staff_salary = (float) $booking->shifts()
                    ->where('shift_status', '!=', 'cancelled')
                    ->sum('shift_salary');
                $adv = (float) ($validated['staff_advance_paid'] ?? 0);
                if ($adv > 0) {
                    $billing->staff_paid_total += $adv;
                    AccountingLedgerEntry::create([
                        'billing_account_id' => $billing->id,
                        'service_booking_id' => $booking->id,
                        'duty_shift_id' => $shift->id,
                        'staff_id' => $validated['staff_id'],
                        'entry_type' => 'STAFF_ADVANCE',
                        'flow_type' => 'DEBIT',
                        'amount' => $adv,
                        'payment_method' => 'CASH',
                        'transaction_date' => $dutyInAt->toDateString(),
                        'reference_note' => 'Staff handover advance cash',
                    ]);
                }
                $billing->billing_status = $this->resolveBillingStatus(
                    (float) $billing->total_customer_charge,
                    (float) $billing->customer_paid_total,
                    (float) $billing->total_staff_salary,
                    (float) $billing->staff_paid_total
                );
                $billing->save();
            }
        });

        return back()->with('success', 'Staff handover shift added to booking!');
    }

    /**
     * Update/complete a specific duty shift and sync billing salary totals.
     */
    public function updateShift(Request $request, DutyShift $shift): RedirectResponse
    {
        $validated = $request->validate([
            'staff_id' => ['required', 'exists:staff,id'],
            'duty_in_at' => ['required', 'date'],
            'duty_out_at' => ['nullable', 'date'],
            'duty_days_display' => ['nullable', 'string', 'max:100'],
            'duty_days_count' => ['nullable', 'numeric', 'min:0'],
            'shift_salary' => ['required', 'numeric', 'min:0'],
            'shift_status' => ['required', 'string', 'in:active,handed_over,completed,cancelled'],
            'handover_notes' => ['nullable', 'string', 'max:500'],
        ]);

        DB::transaction(function () use ($validated, $shift) {
            $shift->update([
                'staff_id' => $validated['staff_id'],
                'duty_in_at' => $this->normalizeShiftDateInput($validated['duty_in_at']),
                'duty_out_at' => ! empty($validated['duty_out_at']) ? $this->normalizeShiftDateInput($validated['duty_out_at']) : null,
                'duty_days_display' => $validated['duty_days_display'] ?? $shift->duty_days_display,
                'duty_days_count' => $validated['duty_days_count'] ?? $shift->duty_days_count,
                'shift_salary' => $validated['shift_salary'],
                'shift_status' => $validated['shift_status'],
                'handover_notes' => $validated['handover_notes'] ?? $shift->handover_notes,
            ]);

            $booking = $shift->booking;
            $billing = $booking?->billing;
            if ($billing && $booking) {
                $totalSalary = (float) $booking->shifts()
                    ->where('shift_status', '!=', 'cancelled')
                    ->sum('shift_salary');

                $billing->total_staff_salary = $totalSalary;
                $billing->billing_status = $this->resolveBillingStatus(
                    (float) $billing->total_customer_charge,
                    (float) $billing->customer_paid_total,
                    $totalSalary,
                    (float) $billing->staff_paid_total
                );
                $billing->save();
            }
        });

        return back()->with('success', 'Shift record updated and salary totals recalculated!');
    }

    /**
     * Record a financial transaction (Customer payment, Staff advance, or Staff salary payout).
     */
    public function recordPayment(Request $request, ServiceBooking $booking): RedirectResponse
    {
        $validated = $request->validate([
            'entry_type' => ['required', 'string', 'in:CUSTOMER_PAYMENT,CUSTOMER_ADVANCE,STAFF_ADVANCE,STAFF_SALARY_PAYOUT,FOOD_ALLOWANCE'],
            'amount' => ['required', 'numeric', 'min:1'],
            'payment_method' => ['required', 'string', 'in:CASH,GPAY,BANK_TRANSFER,OTHER'],
            'transaction_date' => ['required', 'date'],
            'staff_id' => ['nullable', 'exists:staff,id'],
            'duty_shift_id' => ['nullable', 'exists:duty_shifts,id'],
            'reference_note' => ['nullable', 'string', 'max:255'],
        ]);

        $billing = $booking->billing;
        if (! $billing) {
            return back()->with('error', 'Billing account not found for this booking.');
        }

        DB::transaction(function () use ($validated, $booking, $billing) {
            $isCustomerEntry = in_array($validated['entry_type'], ['CUSTOMER_ADVANCE', 'CUSTOMER_PAYMENT', 'OFFICE_COMMISSION']);
            $flowType = $isCustomerEntry ? 'CREDIT' : 'DEBIT';

            AccountingLedgerEntry::create([
                'billing_account_id' => $billing->id,
                'service_booking_id' => $booking->id,
                'duty_shift_id' => $isCustomerEntry ? null : ($validated['duty_shift_id'] ?? null),
                'staff_id' => $isCustomerEntry ? null : ($validated['staff_id'] ?? null),
                'entry_type' => $validated['entry_type'],
                'flow_type' => $flowType,
                'amount' => $validated['amount'],
                'payment_method' => $validated['payment_method'],
                'transaction_date' => $validated['transaction_date'],
                'reference_note' => $validated['reference_note'] ?? null,
            ]);

            $amount = (float) $validated['amount'];

            if (in_array($validated['entry_type'], ['CUSTOMER_ADVANCE', 'CUSTOMER_PAYMENT'])) {
                $billing->customer_paid_total += $amount;
            } elseif (in_array($validated['entry_type'], ['STAFF_ADVANCE', 'STAFF_SALARY_PAYOUT'])) {
                $billing->staff_paid_total += $amount;
            } elseif ($validated['entry_type'] === 'FOOD_ALLOWANCE') {
                $billing->food_amount += $amount;
            }

            $billing->billing_status = $this->resolveBillingStatus(
                (float) $billing->total_customer_charge,
                (float) $billing->customer_paid_total,
                (float) $billing->total_staff_salary,
                (float) $billing->staff_paid_total
            );
            $billing->save();
        });

        return back()->with('success', 'Payment transaction recorded in accounting journal!');
    }

    /**
     * Build shared filtered query for ledger index and CSV export.
     */
    private function filteredBookingsQuery(string $month, string $serviceType, string $search, string $status)
    {
        $query = ServiceBooking::with([
            'patient.contacts',
            'hospital',
            'shifts.staff',
            'billing.ledgerEntries.staff',
        ]);

        if ($month !== 'all') {
            $query->where(function ($q) use ($month) {
                $q->where('duty_start_date', 'like', "{$month}%")
                    ->orWhereHas('shifts', function ($sq) use ($month) {
                        $sq->where('duty_in_at', 'like', "{$month}%");
                    });
            });
        }

        if ($serviceType !== 'all') {
            $query->where('service_type', $serviceType);
        }

        if ($status !== 'all') {
            $query->where('status', $status);
        }

        if (! empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('booking_code', 'like', "%{$search}%")
                    ->orWhere('location_name', 'like', "%{$search}%")
                    ->orWhere('ward', 'like', "%{$search}%")
                    ->orWhere('care_of', 'like', "%{$search}%")
                    ->orWhereHas('patient', function ($pq) use ($search) {
                        $pq->where('name', 'like', "%{$search}%")
                            ->orWhereHas('contacts', function ($cq) use ($search) {
                                $cq->where('phone', 'like', "%{$search}%")
                                    ->orWhere('name', 'like', "%{$search}%");
                            });
                    })
                    ->orWhereHas('shifts.staff', function ($sq) use ($search) {
                        $sq->where('name', 'like', "%{$search}%")
                            ->orWhere('district', 'like', "%{$search}%")
                            ->orWhere('phone', 'like', "%{$search}%");
                    });
            });
        }

        return $query;
    }

    /**
     * Determine settlement status cleanly from paid vs payable amounts.
     */
    private function resolveBillingStatus(float $custTotal, float $custPaid, float $staffTotal, float $staffPaid): string
    {
        if ($custPaid >= $custTotal && $staffPaid >= $staffTotal) {
            return 'fully_settled';
        }

        if ($custPaid > 0 || $staffPaid > 0) {
            return 'partially_settled';
        }

        return 'pending';
    }

    /**
     * Parse numeric days (including fractions like "8 1/5 days") from display text.
     */
    private function parseDaysFromDisplay(?string $display): float
    {
        if (! $display) {
            return 1.0;
        }

        if (preg_match('/(\d+)\s+(\d+)\/(\d+)/', $display, $m)) {
            return (float) $m[1] + ((int) $m[3] > 0 ? (float) $m[2] / (float) $m[3] : 0.0);
        }

        if (preg_match('/(\d+(?:\.\d+)?)/', $display, $m)) {
            return max(0.1, (float) $m[1]);
        }

        return 1.0;
    }

    private function normalizeShiftDateInput(string $value): Carbon
    {
        $trimmed = trim($value);
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $trimmed)) {
            return Carbon::parse($trimmed.' 09:00:00');
        }

        return Carbon::parse($trimmed);
    }

    /**
     * Recalculate worked days and pro-rata salary for a shift being closed at dutyOut.
     *
     * @return array<string, float|string>
     */
    private function recalculateShiftMetricsFromDates(DutyShift $shift, Carbon $dutyOut): array
    {
        if (! $shift->duty_in_at) {
            return [];
        }

        $inDay = Carbon::parse($shift->duty_in_at)->startOfDay();
        $outDay = $dutyOut->copy()->startOfDay();
        if ($outDay->lte($inDay)) {
            return [];
        }

        $elapsedDays = (float) $inDay->diffInDays($outDay);
        $daysDisplay = (int) $elapsedDays.' '.((int) $elapsedDays === 1 ? 'day' : 'days');

        $origDays = (float) $shift->duty_days_count;
        if ($origDays <= 0) {
            $origDays = $this->parseDaysFromDisplay($shift->duty_days_display);
        }

        $origSalary = (float) $shift->shift_salary;

        $updates = [
            'duty_days_count' => $elapsedDays,
            'duty_days_display' => $daysDisplay,
        ];

        if ($origDays > 0 && $origSalary > 0) {
            $updates['shift_salary'] = (float) round($elapsedDays * ($origSalary / $origDays));
        }

        return $updates;
    }
}
