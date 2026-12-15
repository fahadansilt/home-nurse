<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AccountingLedgerEntry;
use App\Models\AuditLog;
use App\Models\BillingAccount;
use App\Models\DutyShift;
use App\Models\Hospital;
use App\Models\Patient;
use App\Models\PatientContact;
use App\Models\ServiceBooking;
use App\Models\ServiceInquiry;
use App\Models\Staff;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class InquiryController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->query('status', 'all');

        $query = ServiceInquiry::query();

        if ($status !== 'all') {
            $query->where('status', $status);
        }

        $inquiries = $query->latest()->get();
        $staffList = Staff::where('is_active', true)->orderBy('name')->get();
        $hospitalsList = Hospital::orderBy('name')->get();

        return Inertia::render('Admin/Inquiries/Index', [
            'inquiries' => $inquiries,
            'staffList' => $staffList,
            'hospitalsList' => $hospitalsList,
            'filters' => [
                'status' => $status,
            ],
        ]);
    }

    public function updateStatus(Request $request, ServiceInquiry $inquiry): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', 'in:new,contacted,converted,closed'],
        ]);

        $oldStatus = $inquiry->status;

        $inquiry->update([
            'status' => $validated['status'],
        ]);

        AuditLog::record(
            action: 'inquiry.status_updated',
            module: 'inquiry',
            description: "Updated inquiry #{$inquiry->id} ({$inquiry->name}) status from {$oldStatus} to {$validated['status']}",
            subject: $inquiry,
            subjectLabel: "Inquiry #{$inquiry->id} • {$inquiry->name}",
            oldValues: ['status' => $oldStatus],
            newValues: ['status' => $validated['status']],
            request: $request,
        );

        return back()->with('success', 'Inquiry status updated!');
    }

    /**
     * Convert a public inquiry directly into an active Duty Booking.
     */
    public function convertToBooking(Request $request, ServiceInquiry $inquiry): RedirectResponse
    {
        $validated = $request->validate([
            'patient_name' => ['required', 'string', 'max:255'],
            'patient_gender' => ['required', 'string', 'in:male,female,other'],
            'patient_age' => ['nullable', 'integer', 'min:0', 'max:130'],
            'bystander_name' => ['required', 'string', 'max:255'],
            'bystander_phone' => ['required', 'string', 'max:20'],
            'service_type' => ['required', 'string', 'in:hospital_duty,home_care,delivery_care,ambulance'],
            'location_name' => ['required', 'string', 'max:255'],
            'ward' => ['nullable', 'string', 'max:255'],
            'duty_start_date' => ['required', 'date'],
            'staff_id' => ['required', 'exists:staff,id'],
            'duty_days_display' => ['nullable', 'string', 'max:100'],
            'duty_days_count' => ['nullable', 'numeric', 'min:0.1'],
            'shift_salary' => ['required', 'numeric', 'min:0'],
            'office_charge' => ['required', 'numeric', 'min:0'],
            'total_customer_charge' => ['required', 'numeric', 'min:0'],
            'customer_advance_paid' => ['nullable', 'numeric', 'min:0'],
        ]);

        DB::transaction(function () use ($validated, $inquiry, $request) {
            $patient = Patient::create([
                'name' => $validated['patient_name'],
                'gender' => $validated['patient_gender'],
                'age' => $validated['patient_age'] ?? null,
                'category' => $validated['service_type'] === 'delivery_care' ? 'delivery_maternity' : 'general_care',
                'city_area' => $validated['location_name'],
                'medical_notes' => $inquiry->message,
            ]);

            PatientContact::create([
                'patient_id' => $patient->id,
                'name' => $validated['bystander_name'],
                'relationship' => 'bystander',
                'phone' => preg_replace('/[^0-9]/', '', $validated['bystander_phone']),
                'is_primary' => true,
            ]);

            $bookingCode = ServiceBooking::generateBookingCode($validated['duty_start_date']);

            $daysCount = isset($validated['duty_days_count']) ? (float) $validated['duty_days_count'] : 28.0;
            $formattedDays = rtrim(rtrim(number_format($daysCount, 2, '.', ''), '0'), '.').' '.($daysCount === 1.0 ? 'day' : 'days');

            $booking = ServiceBooking::create([
                'booking_code' => $bookingCode,
                'patient_id' => $patient->id,
                'service_type' => $validated['service_type'],
                'location_name' => $validated['location_name'],
                'ward' => $validated['ward'] ?? null,
                'care_of' => 'Website Lead',
                'duty_start_date' => $validated['duty_start_date'],
                'package_duration_days' => max(1, (int) round($daysCount)),
                'status' => 'active',
                'remarks' => $inquiry->message,
            ]);

            $custPaid = (float) ($validated['customer_advance_paid'] ?? 0);
            $shiftSalary = (float) $validated['shift_salary'];

            $billing = BillingAccount::create([
                'service_booking_id' => $booking->id,
                'total_customer_charge' => $validated['total_customer_charge'],
                'office_charge' => $validated['office_charge'],
                'total_staff_salary' => $shiftSalary,
                'customer_paid_total' => $custPaid,
                'staff_paid_total' => 0,
                'billing_status' => $custPaid > 0 ? 'partially_settled' : 'pending',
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
                    'reference_note' => 'Agency service fee (Converted from Web Lead)',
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
                    'reference_note' => 'Customer advance on booking',
                ]);
            }

            DutyShift::create([
                'service_booking_id' => $booking->id,
                'staff_id' => $validated['staff_id'],
                'duty_in_at' => Carbon::parse($validated['duty_start_date'].' 09:00:00'),
                'duty_days_display' => $validated['duty_days_display'] ?? $formattedDays,
                'duty_days_count' => $daysCount,
                'duty_context' => $validated['service_type'] === 'home_care' ? 'home' : 'hospital',
                'shift_status' => 'active',
                'shift_salary' => $shiftSalary,
                'handover_notes' => 'Converted from website inquiry #'.$inquiry->id,
            ]);

            $inquiry->update(['status' => 'converted']);

            AuditLog::record(
                action: 'inquiry.converted',
                module: 'inquiry',
                description: "Converted inquiry #{$inquiry->id} ({$inquiry->name}) into booking {$booking->booking_code}",
                subject: $booking,
                subjectLabel: "{$booking->booking_code} • {$patient->name}",
                newValues: [
                    'inquiry_id' => $inquiry->id,
                    'booking_code' => $booking->booking_code,
                    'patient_name' => $patient->name,
                    'total_customer_charge' => (float) $validated['total_customer_charge'],
                ],
                request: $request,
            );
        });

        return redirect()->route('admin.ledger.index')->with('success', 'Inquiry converted into an active Duty Booking!');
    }
}
