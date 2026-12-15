<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\InteractsWithPrintViews;
use App\Http\Controllers\Controller;
use App\Models\AccountingLedgerEntry;
use App\Models\AuditLog;
use App\Models\BillingAccount;
use App\Models\DutyShift;
use App\Models\Hospital;
use App\Models\Patient;
use App\Models\PatientContact;
use App\Models\ServiceBooking;
use App\Models\Staff;
use Carbon\Carbon;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LedgerController extends Controller
{
    use InteractsWithPrintViews;

    /**
     * Display the main duty ledger matrix.
     */
    public function index(Request $request): Response
    {
        $filters = $this->resolveLedgerFilters($request);
        $bookings = $this->filteredOrderedBookings($filters);

        $allStaff = Staff::where('is_active', true)->orderBy('name')->get();
        $allHospitals = Hospital::orderBy('name')->get();
        $summary = $this->computeLedgerSummary($bookings);

        $availableMonths = $this->availableBookingMonths();

        return Inertia::render('Admin/Ledger/Index', [
            'bookings' => $bookings,
            'availableMonths' => $availableMonths,
            'filters' => $filters,
            'summary' => $summary,
            'staffList' => $allStaff,
            'hospitalsList' => $allHospitals,
        ]);
    }

    /**
     * Render the clean HTML Blade print view for filtered duty ledger records.
     */
    public function print(Request $request): View
    {
        $filters = $this->resolveLedgerFilters($request);
        $bookings = $this->filteredOrderedBookings($filters);
        $summary = $this->computeLedgerSummary($bookings);

        $rows = $bookings->map(function (ServiceBooking $booking): array {
            $contacts = $booking->patient?->contacts ?? collect();
            $primaryContact = $contacts->firstWhere('is_primary', true) ?? $contacts->first();
            $relativeContact = $primaryContact
                ? $contacts->first(fn (PatientContact $c) => $c->id !== $primaryContact->id)
                : null;
            $billing = $booking->billing;

            $officeCharge = (float) ($billing?->office_charge ?? 0);
            $custTotal = (float) ($billing?->total_customer_charge ?? 0);
            $custPaid = (float) ($billing?->customer_paid_total ?? 0);
            $custDue = max(0, $custTotal - $custPaid);
            $staffSalary = (float) ($billing?->total_staff_salary ?? 0);
            $staffPaid = (float) ($billing?->staff_paid_total ?? 0);
            $staffDue = max(0, $staffSalary - $staffPaid);

            $shifts = $booking->shifts->map(function (DutyShift $shift): array {
                return [
                    'staff_name' => $shift->staff?->name ?? 'Unassigned',
                    'staff_district' => $shift->staff?->district,
                    'staff_phone' => $shift->staff?->phone,
                    'duty_in' => $this->formatPrintDate($shift->duty_in_at),
                    'duty_out' => $shift->duty_out_at ? $this->formatPrintDate($shift->duty_out_at) : 'Ongoing',
                    'is_ongoing' => $shift->duty_out_at === null,
                    'days_display' => $shift->duty_days_display ?: (($shift->duty_days_count ?? 1).' days'),
                ];
            })->values()->all();

            return [
                'start_date' => $this->formatPrintDate($booking->duty_start_date),
                'booking_code' => $booking->booking_code,
                'status' => $booking->status,
                'service_type_label' => $this->formatServiceTypeLabel((string) $booking->service_type),
                'care_of' => $booking->care_of,
                'location_name' => $booking->location_name,
                'ward' => $booking->ward,
                'patient_name' => $booking->patient?->name ?? '-',
                'patient_age' => $booking->patient?->age,
                'patient_weight' => $booking->patient?->weight,
                'patient_gender' => $booking->patient?->gender,
                'contact_name' => $primaryContact?->name,
                'contact_relationship' => $primaryContact?->relationship,
                'contact_phone' => $primaryContact?->phone,
                'contact_alt_phone' => $primaryContact?->alternate_phone,
                'relative_name' => $relativeContact?->name,
                'relative_phone' => $relativeContact?->phone,
                'shifts' => $shifts,
                'office_fee' => $this->formatInr($officeCharge),
                'cust_billed' => $this->formatInr($custTotal),
                'cust_paid' => $this->formatInr($custPaid),
                'cust_due' => $this->formatInr($custDue),
                'has_cust_due' => $custDue > 0,
                'staff_salary' => $this->formatInr($staffSalary),
                'staff_paid' => $this->formatInr($staffPaid),
                'staff_due' => $this->formatInr($staffDue),
                'has_staff_due' => $staffDue > 0,
            ];
        })->values()->all();

        $formattedSummary = [
            'total_bookings' => $summary['total_bookings'],
            'office_charge_total' => $this->formatInr($summary['office_charge_total']),
            'customer_billing_total' => $this->formatInr($summary['customer_billing_total']),
            'customer_paid_total' => $this->formatInr($summary['customer_paid_total']),
            'customer_due_total' => $this->formatInr($summary['customer_due_total']),
            'staff_salary_total' => $this->formatInr($summary['staff_salary_total']),
            'staff_paid_total' => $this->formatInr($summary['staff_paid_total']),
            'staff_due_total' => $this->formatInr($summary['staff_due_total']),
        ];

        return view('print.ledger', [
            'rows' => $rows,
            'filters' => $filters,
            'filterMeta' => $this->buildLedgerFilterSummary($filters),
            'monthOptions' => $this->buildMonthOptions($this->availableBookingMonths(), $filters['month']),
            'printAction' => route('admin.ledger.print'),
            'summary' => $formattedSummary,
            'backUrl' => $this->buildBackUrl('admin.ledger.index', $filters),
            'generatedAt' => now()->format('d M Y, h:i A'),
        ]);
    }

    /**
     * Export filtered ledger records to CSV.
     */
    public function exportCsv(Request $request): StreamedResponse
    {
        $filters = $this->resolveLedgerFilters($request);
        $bookings = $this->filteredOrderedBookings($filters);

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
            'patient_weight' => ['nullable', 'numeric', 'min:1', 'max:500'],
            'patient_category' => ['nullable', 'string'],
            'bystander_name' => ['required', 'string', 'max:255'],
            'bystander_phone' => ['required', 'string', 'max:20'],
            'bystander_alt_phone' => ['nullable', 'string', 'max:20'],
            'relative_name' => ['nullable', 'string', 'max:255'],
            'relative_phone' => ['nullable', 'string', 'max:20'],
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

        DB::transaction(function () use ($validated, $request) {
            $patient = Patient::create([
                'name' => $validated['patient_name'],
                'gender' => $validated['patient_gender'],
                'age' => $validated['patient_age'] ?? null,
                'weight' => $validated['patient_weight'] ?? null,
                'category' => $validated['patient_category'] ?? 'general_care',
                'city_area' => $validated['location_name'],
            ]);

            $this->syncPatientContacts($patient, $validated);

            $bookingCode = ServiceBooking::generateBookingCode($validated['duty_start_date']);

            $daysCount = isset($validated['duty_days_count'])
                ? (float) $validated['duty_days_count']
                : $this->parseDaysFromDisplay($validated['duty_days_display'] ?? null);
            $daysDisplay = isset($validated['duty_days_count'])
                ? $this->formatDaysDisplay($daysCount)
                : ($validated['duty_days_display'] ?? $this->formatDaysDisplay($daysCount));

            $packageDurationDays = $validated['package_duration_days'] ?? null;
            if ($daysCount > 0 && ($packageDurationDays === null || ((int) $packageDurationDays === 28 && $daysCount !== 28.0))) {
                $packageDurationDays = max(1, (int) round($daysCount));
            }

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
                'package_duration_days' => $packageDurationDays ?? 28,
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

            AuditLog::record(
                action: 'booking.created',
                module: 'booking',
                description: "Created duty booking {$booking->booking_code} for {$patient->name}",
                subject: $booking,
                subjectLabel: "{$booking->booking_code} • {$patient->name}",
                newValues: [
                    'booking_code' => $booking->booking_code,
                    'patient_name' => $patient->name,
                    'service_type' => $booking->service_type,
                    'location_name' => $booking->location_name,
                    'package_duration_days' => $booking->package_duration_days,
                    'total_customer_charge' => (float) $validated['total_customer_charge'],
                    'office_charge' => (float) $validated['office_charge'],
                ],
                request: $request,
            );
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
            'patient_weight' => ['nullable', 'numeric', 'min:1', 'max:500'],
            'bystander_name' => ['required', 'string', 'max:255'],
            'bystander_phone' => ['required', 'string', 'max:20'],
            'bystander_alt_phone' => ['nullable', 'string', 'max:20'],
            'relative_name' => ['nullable', 'string', 'max:255'],
            'relative_phone' => ['nullable', 'string', 'max:20'],
            'service_type' => ['required', 'string', 'in:hospital_duty,home_care,delivery_care,ambulance'],
            'location_name' => ['required', 'string', 'max:255'],
            'hospital_id' => ['nullable', 'exists:hospitals,id'],
            'ward' => ['nullable', 'string', 'max:255'],
            'care_of' => ['nullable', 'string', 'max:255'],
            'duty_start_date' => ['required', 'date'],
            'duty_end_date' => ['nullable', 'date', 'after_or_equal:duty_start_date'],
            'status' => ['required', 'string', 'in:active,completed,cancelled'],
            'total_customer_charge' => ['required', 'numeric', 'min:0'],
            'office_charge' => ['required', 'numeric', 'min:0'],
            'remarks' => ['nullable', 'string', 'max:1000'],
        ]);

        $billing = $booking->billing;
        if ($billing && (float) $validated['total_customer_charge'] < (float) $billing->customer_paid_total) {
            throw ValidationException::withMessages([
                'total_customer_charge' => 'Total bill cannot be less than the already paid customer amount ('.$this->formatInr($billing->customer_paid_total).').',
            ]);
        }

        DB::transaction(function () use ($validated, $booking, $request) {
            $beforeState = [
                'patient_name' => $booking->patient?->name,
                'patient_weight' => $booking->patient?->weight,
                'service_type' => $booking->service_type,
                'location_name' => $booking->location_name,
                'ward' => $booking->ward,
                'duty_start_date' => $booking->duty_start_date?->format('Y-m-d'),
                'duty_end_date' => $booking->duty_end_date?->format('Y-m-d'),
                'status' => $booking->status,
                'total_customer_charge' => (float) ($booking->billing?->total_customer_charge ?? 0),
                'office_charge' => (float) ($booking->billing?->office_charge ?? 0),
            ];

            if ($booking->patient) {
                $booking->patient->update([
                    'name' => $validated['patient_name'],
                    'gender' => $validated['patient_gender'],
                    'age' => $validated['patient_age'] ?? null,
                    'weight' => $validated['patient_weight'] ?? null,
                    'city_area' => $validated['location_name'],
                ]);

                $this->syncPatientContacts($booking->patient, $validated);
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
                $closeDate = ! empty($validated['duty_end_date'])
                    ? $this->normalizeShiftDateInput($validated['duty_end_date'])
                    : now();

                $activeShifts = $booking->shifts()->where('shift_status', 'active')->get();
                foreach ($activeShifts as $activeShift) {
                    $dutyOut = $activeShift->duty_out_at
                        ? Carbon::parse($activeShift->duty_out_at)
                        : $closeDate;

                    $recalculated = $this->recalculateShiftMetricsFromDates($activeShift, $dutyOut);
                    $activeShift->update(array_merge([
                        'shift_status' => 'completed',
                        'duty_out_at' => $dutyOut,
                    ], $recalculated));
                }
            }

            $billing = $booking->billing;
            if ($billing) {
                $totalStaffSalary = (float) $booking->shifts()
                    ->where('shift_status', '!=', 'cancelled')
                    ->sum('shift_salary');

                $billing->update([
                    'total_customer_charge' => $validated['total_customer_charge'],
                    'office_charge' => $validated['office_charge'],
                    'total_staff_salary' => $totalStaffSalary,
                    'billing_status' => $validated['status'] === 'cancelled'
                        ? 'cancelled'
                        : $this->resolveBillingStatus(
                            (float) $validated['total_customer_charge'],
                            (float) $billing->customer_paid_total,
                            $totalStaffSalary,
                            (float) $billing->staff_paid_total
                        ),
                ]);
            }

            $afterState = [
                'patient_name' => $validated['patient_name'],
                'patient_weight' => $validated['patient_weight'] ?? null,
                'service_type' => $validated['service_type'],
                'location_name' => $validated['location_name'],
                'ward' => $validated['ward'] ?? null,
                'duty_start_date' => $validated['duty_start_date'],
                'duty_end_date' => $validated['duty_end_date'] ?? null,
                'status' => $validated['status'],
                'total_customer_charge' => (float) $validated['total_customer_charge'],
                'office_charge' => (float) $validated['office_charge'],
            ];
            $diff = AuditLog::diffAttributes($beforeState, $afterState);

            AuditLog::record(
                action: 'booking.updated',
                module: 'booking',
                description: "Updated booking {$booking->booking_code} ({$validated['patient_name']})",
                subject: $booking,
                subjectLabel: "{$booking->booking_code} • {$validated['patient_name']}",
                oldValues: $diff['old'],
                newValues: $diff['new'],
                request: $request,
            );
        });

        return back()->with('success', "Booking {$booking->booking_code} updated successfully!");
    }

    /**
     * Delete an erroneous booking record.
     */
    public function destroyBooking(Request $request, ServiceBooking $booking): RedirectResponse
    {
        $code = $booking->booking_code;
        $patientName = $booking->patient?->name ?? 'Patient';
        $snapshot = [
            'booking_code' => $code,
            'patient_name' => $patientName,
            'status' => $booking->status,
            'total_customer_charge' => (float) ($booking->billing?->total_customer_charge ?? 0),
        ];

        $booking->delete();

        AuditLog::record(
            action: 'booking.deleted',
            module: 'booking',
            description: "Deleted booking {$code} ({$patientName})",
            subject: $booking,
            subjectLabel: "{$code} • {$patientName}",
            oldValues: $snapshot,
            request: $request,
        );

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

        DB::transaction(function () use ($validated, $booking, $request) {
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

            $daysCount = isset($validated['duty_days_count'])
                ? (float) $validated['duty_days_count']
                : $this->parseDaysFromDisplay($validated['duty_days_display'] ?? null);
            $daysDisplay = isset($validated['duty_days_count'])
                ? $this->formatDaysDisplay($daysCount)
                : ($validated['duty_days_display'] ?? $this->formatDaysDisplay($daysCount));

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

            $staffName = $shift->staff?->name ?? "Staff #{$shift->staff_id}";
            AuditLog::record(
                action: 'shift.added',
                module: 'shift',
                description: "Assigned shift to {$staffName} on {$booking->booking_code} ({$shift->duty_days_display})",
                subject: $shift,
                subjectLabel: "{$booking->booking_code} • {$staffName}",
                newValues: [
                    'staff_id' => $shift->staff_id,
                    'duty_in_at' => $shift->duty_in_at?->format('Y-m-d'),
                    'duty_days_display' => $shift->duty_days_display,
                    'shift_salary' => (float) $shift->shift_salary,
                ],
                request: $request,
            );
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

        DB::transaction(function () use ($validated, $shift, $request) {
            $beforeState = [
                'staff_id' => $shift->staff_id,
                'duty_in_at' => $shift->duty_in_at?->format('Y-m-d'),
                'duty_out_at' => $shift->duty_out_at?->format('Y-m-d'),
                'duty_days_count' => (float) $shift->duty_days_count,
                'shift_salary' => (float) $shift->shift_salary,
                'shift_status' => $shift->shift_status,
            ];

            $nextDaysCount = isset($validated['duty_days_count'])
                ? (float) $validated['duty_days_count']
                : (! empty($validated['duty_days_display']) ? $this->parseDaysFromDisplay($validated['duty_days_display']) : (float) $shift->duty_days_count);
            $nextDaysDisplay = isset($validated['duty_days_count'])
                ? $this->formatDaysDisplay($nextDaysCount)
                : ($validated['duty_days_display'] ?? $shift->duty_days_display);

            $shift->update([
                'staff_id' => $validated['staff_id'],
                'duty_in_at' => $this->normalizeShiftDateInput($validated['duty_in_at']),
                'duty_out_at' => ! empty($validated['duty_out_at']) ? $this->normalizeShiftDateInput($validated['duty_out_at']) : null,
                'duty_days_display' => $nextDaysDisplay,
                'duty_days_count' => $nextDaysCount,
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

            $afterState = [
                'staff_id' => $shift->staff_id,
                'duty_in_at' => $shift->duty_in_at?->format('Y-m-d'),
                'duty_out_at' => $shift->duty_out_at?->format('Y-m-d'),
                'duty_days_count' => (float) $shift->duty_days_count,
                'shift_salary' => (float) $shift->shift_salary,
                'shift_status' => $shift->shift_status,
            ];
            $diff = AuditLog::diffAttributes($beforeState, $afterState);
            $bookingCode = $booking?->booking_code ?? "Booking #{$shift->service_booking_id}";

            AuditLog::record(
                action: 'shift.updated',
                module: 'shift',
                description: "Updated shift on {$bookingCode} (status: {$shift->shift_status})",
                subject: $shift,
                subjectLabel: "{$bookingCode} • ".($shift->staff?->name ?? "Staff #{$shift->staff_id}"),
                oldValues: $diff['old'],
                newValues: $diff['new'],
                request: $request,
            );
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

        DB::transaction(function () use ($validated, $booking, $billing, $request) {
            $isCustomerEntry = in_array($validated['entry_type'], ['CUSTOMER_ADVANCE', 'CUSTOMER_PAYMENT', 'OFFICE_COMMISSION']);
            $flowType = $isCustomerEntry ? 'CREDIT' : 'DEBIT';

            $entry = AccountingLedgerEntry::create([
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

            AuditLog::record(
                action: 'payment.recorded',
                module: 'payment',
                description: "Recorded {$validated['entry_type']} of ".$this->formatInr($amount)." via {$validated['payment_method']} for {$booking->booking_code}",
                subject: $entry,
                subjectLabel: "{$booking->booking_code} • {$validated['entry_type']}",
                newValues: [
                    'entry_type' => $validated['entry_type'],
                    'flow_type' => $flowType,
                    'amount' => $amount,
                    'payment_method' => $validated['payment_method'],
                    'transaction_date' => $validated['transaction_date'],
                ],
                request: $request,
            );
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
     * Format numeric days into consistent singular/plural display text.
     */
    private function formatDaysDisplay(float $days): string
    {
        $clean = rtrim(rtrim(number_format($days, 2, '.', ''), '0'), '.');

        return $clean.' '.($days === 1.0 ? 'day' : 'days');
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

    /**
     * Extract normalized filter inputs for ledger listings, print views, and CSV export.
     *
     * @return array{month: string, type: string, search: string, status: string}
     */
    private function resolveLedgerFilters(Request $request): array
    {
        return [
            'month' => (string) $request->query('month', 'all'),
            'type' => (string) $request->query('type', 'all'),
            'search' => (string) $request->query('search', ''),
            'status' => (string) $request->query('status', 'all'),
        ];
    }

    /**
     * Fetch ordered bookings matching the resolved filters.
     *
     * @param  array{month: string, type: string, search: string, status: string}  $filters
     * @return Collection<int, ServiceBooking>
     */
    private function filteredOrderedBookings(array $filters): Collection
    {
        return $this->filteredBookingsQuery(
            $filters['month'],
            $filters['type'],
            $filters['search'],
            $filters['status']
        )
            ->orderByDesc('duty_start_date')
            ->orderByDesc('id')
            ->get();
    }

    /**
     * Compute aggregate financial totals across a filtered collection of bookings.
     *
     * @param  Collection<int, ServiceBooking>  $bookings
     * @return array{
     *     total_bookings: int,
     *     office_charge_total: float,
     *     customer_billing_total: float,
     *     customer_paid_total: float,
     *     customer_due_total: float,
     *     staff_salary_total: float,
     *     staff_paid_total: float,
     *     staff_due_total: float
     * }
     */
    private function computeLedgerSummary(Collection $bookings): array
    {
        $totalOfficeCharges = (float) $bookings->sum(fn ($b) => (float) ($b->billing->office_charge ?? 0));
        $totalCustomerBilling = (float) $bookings->sum(fn ($b) => (float) ($b->billing->total_customer_charge ?? 0));
        $totalCustomerPaid = (float) $bookings->sum(fn ($b) => (float) ($b->billing->customer_paid_total ?? 0));
        $totalStaffSalary = (float) $bookings->sum(fn ($b) => (float) ($b->billing->total_staff_salary ?? 0));
        $totalStaffPaid = (float) $bookings->sum(fn ($b) => (float) ($b->billing->staff_paid_total ?? 0));

        return [
            'total_bookings' => $bookings->count(),
            'office_charge_total' => $totalOfficeCharges,
            'customer_billing_total' => $totalCustomerBilling,
            'customer_paid_total' => $totalCustomerPaid,
            'customer_due_total' => max(0.0, $totalCustomerBilling - $totalCustomerPaid),
            'staff_salary_total' => $totalStaffSalary,
            'staff_paid_total' => $totalStaffPaid,
            'staff_due_total' => max(0.0, $totalStaffSalary - $totalStaffPaid),
        ];
    }

    /**
     * Map internal service type keys to readable display labels.
     */
    private function formatServiceTypeLabel(string $serviceType): string
    {
        return match ($serviceType) {
            'hospital_duty' => 'Hospital Duty',
            'home_care' => 'Home Care',
            'delivery_care' => 'Delivery Care',
            'ambulance' => 'Ambulance',
            default => ucwords(str_replace('_', ' ', $serviceType)),
        };
    }

    /**
     * Fetch distinct YYYY-MM month keys present in duty bookings.
     *
     * @return Collection<int, string>
     */
    private function availableBookingMonths(): Collection
    {
        return ServiceBooking::query()
            ->selectRaw('DISTINCT substr(duty_start_date, 1, 7) as month_key')
            ->orderByDesc('month_key')
            ->pluck('month_key')
            ->filter()
            ->values();
    }

    /**
     * Build a concise filter description line for print headers.
     *
     * @param  array{month: string, type: string, search: string, status: string}  $filters
     */
    private function buildLedgerFilterSummary(array $filters): string
    {
        $parts = [
            'Period: '.$this->formatMonthLabel($filters['month']),
            'Care Type: '.($filters['type'] === 'all' ? 'All' : $this->formatServiceTypeLabel($filters['type'])),
            'Status: '.($filters['status'] === 'all' ? 'All' : ucfirst($filters['status'])),
        ];

        if ($filters['search'] !== '') {
            $parts[] = 'Search: "'.$filters['search'].'"';
        }

        return implode(' • ', $parts);
    }

    /**
     * Create or update primary bystander and optional secondary relative contacts for a patient.
     *
     * @param  array<string, mixed>  $validated
     */
    private function syncPatientContacts(Patient $patient, array $validated): void
    {
        $primaryPhone = preg_replace('/[^0-9]/', '', (string) $validated['bystander_phone']);
        $altPhone = ! empty($validated['bystander_alt_phone'])
            ? preg_replace('/[^0-9]/', '', (string) $validated['bystander_alt_phone'])
            : null;

        $primaryContact = $patient->contacts()
            ->orderByDesc('is_primary')
            ->orderBy('id')
            ->first();

        if ($primaryContact) {
            $primaryContact->update([
                'name' => $validated['bystander_name'],
                'phone' => $primaryPhone,
                'alternate_phone' => $altPhone,
            ]);
        } else {
            $primaryContact = PatientContact::create([
                'patient_id' => $patient->id,
                'name' => $validated['bystander_name'],
                'relationship' => $validated['relationship'] ?? 'bystander',
                'phone' => $primaryPhone,
                'alternate_phone' => $altPhone,
                'is_primary' => true,
            ]);
        }

        $relativeName = trim((string) ($validated['relative_name'] ?? ''));
        $relativePhone = preg_replace('/[^0-9]/', '', (string) ($validated['relative_phone'] ?? ''));

        $relativeContact = $patient->contacts()
            ->where('id', '!=', $primaryContact->id)
            ->orderBy('id')
            ->first();

        if ($relativeName !== '' || $relativePhone !== '') {
            if ($relativeContact) {
                $relativeContact->update([
                    'name' => $relativeName !== '' ? $relativeName : ($relativeContact->name ?: 'Relative'),
                    'phone' => $relativePhone,
                ]);
            } else {
                PatientContact::create([
                    'patient_id' => $patient->id,
                    'name' => $relativeName !== '' ? $relativeName : 'Relative',
                    'relationship' => 'relative',
                    'phone' => $relativePhone,
                    'is_primary' => false,
                ]);
            }
        } elseif ($relativeContact && $relativeContact->relationship === 'relative') {
            $relativeContact->delete();
        }
    }
}
