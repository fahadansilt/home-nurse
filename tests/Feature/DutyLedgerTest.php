<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\DutyShift;
use App\Models\Hospital;
use App\Models\Patient;
use App\Models\ServiceBooking;
use App\Models\ServiceInquiry;
use App\Models\Staff;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DutyLedgerTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_admin_pages(): void
    {
        $this->get('/admin')->assertRedirect('/login');
        $this->get('/admin/login')->assertRedirect('/login');
        $this->get('/dashboard')->assertRedirect('/login');
        $this->get('/admin/ledger')->assertRedirect('/login');
        $this->get('/admin/ledger/print')->assertRedirect('/login');
        $this->get('/admin/accounting')->assertRedirect('/login');
        $this->get('/admin/accounting/print')->assertRedirect('/login');
        $this->get('/admin/staff')->assertRedirect('/login');
        $this->get('/admin/patients')->assertRedirect('/login');
        $this->get('/admin/inquiries')->assertRedirect('/login');
        $this->get('/admin/audit-logs')->assertRedirect('/login');
        $this->get('/admin/guide')->assertRedirect('/login');
    }

    public function test_admin_can_view_all_admin_pages(): void
    {
        $admin = User::factory()->create();

        $this->actingAs($admin)->get('/admin')->assertStatus(200);
        $this->actingAs($admin)->get('/dashboard')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/ledger')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/accounting')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/staff')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/patients')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/inquiries')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/audit-logs')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/guide')->assertStatus(200);
    }

    public function test_admin_can_create_update_handover_pay_and_delete_booking(): void
    {
        $admin = User::factory()->create();
        $staff1 = Staff::create([
            'name' => 'Mini Ekm',
            'phone' => '7306568347',
            'district' => 'Ernakulam',
            'role_type' => 'staff_nurse',
            'is_active' => true,
        ]);
        $staff2 = Staff::create([
            'name' => 'Sreeja Thrissur',
            'phone' => '9037773612',
            'district' => 'Thrissur',
            'role_type' => 'staff_nurse',
            'is_active' => true,
        ]);
        $hospital = Hospital::create([
            'name' => 'GMC Kalamassery',
            'type' => 'hospital',
            'area' => 'Kalamassery',
        ]);

        // 1. Create booking
        $this->actingAs($admin)->post('/admin/ledger/bookings', [
            'patient_name' => 'John Doe',
            'patient_gender' => 'male',
            'patient_age' => 65,
            'patient_category' => 'general_care',
            'bystander_name' => 'Jane Doe',
            'bystander_phone' => '9847111222',
            'relationship' => 'wife',
            'service_type' => 'hospital_duty',
            'location_name' => 'GMC Kalamassery',
            'hospital_id' => $hospital->id,
            'ward' => 'ICU',
            'care_of' => 'Dr. Paul',
            'duty_start_date' => '2026-03-18',
            'package_duration_days' => 28,
            'staff_id' => $staff1->id,
            'duty_in_time' => '09:00',
            'duty_days_display' => '10 days',
            'duty_days_count' => 10,
            'shift_salary' => 10000,
            'office_charge' => 2000,
            'total_customer_charge' => 20000,
            'customer_advance_paid' => 5000,
            'staff_advance_paid' => 1000,
        ])->assertRedirect('/admin/ledger');

        $booking = ServiceBooking::firstOrFail();
        $this->assertEquals('KC-2026-03-01', $booking->booking_code);
        $this->assertDatabaseHas('patients', ['name' => 'John Doe']);
        $this->assertDatabaseHas('billing_accounts', [
            'service_booking_id' => $booking->id,
            'office_charge' => 2000,
            'customer_paid_total' => 5000,
            'total_staff_salary' => 10000,
            'staff_paid_total' => 1000,
        ]);

        // 2. Update booking
        $this->actingAs($admin)->put("/admin/ledger/bookings/{$booking->id}", [
            'patient_name' => 'John Doe Updated',
            'patient_gender' => 'male',
            'patient_age' => 66,
            'bystander_name' => 'Jane Doe',
            'bystander_phone' => '9847111222',
            'service_type' => 'hospital_duty',
            'location_name' => 'GMC Kalamassery',
            'ward' => 'B Ward',
            'duty_start_date' => '2026-03-18',
            'status' => 'active',
            'total_customer_charge' => 22000,
            'office_charge' => 2500,
        ])->assertRedirect();

        $this->assertDatabaseHas('patients', ['name' => 'John Doe Updated', 'age' => 66]);
        $this->assertDatabaseHas('service_bookings', ['id' => $booking->id, 'ward' => 'B Ward']);

        // 3. Add handover shift (auto closes previous active shift)
        $this->actingAs($admin)->post("/admin/ledger/bookings/{$booking->id}/shifts", [
            'staff_id' => $staff2->id,
            'duty_in_at' => '2026-03-28 09:00:00',
            'duty_days_display' => '10 days',
            'duty_days_count' => 10,
            'shift_salary' => 9500,
            'staff_advance_paid' => 500,
            'close_previous_shift' => true,
        ])->assertRedirect();

        $firstShift = DutyShift::where('service_booking_id', $booking->id)->where('staff_id', $staff1->id)->firstOrFail();
        $secondShift = DutyShift::where('service_booking_id', $booking->id)->where('staff_id', $staff2->id)->firstOrFail();
        $this->assertEquals('handed_over', $firstShift->shift_status);
        $this->assertDatabaseHas('billing_accounts', [
            'service_booking_id' => $booking->id,
            'total_staff_salary' => 19500,
            'staff_paid_total' => 1500,
        ]);

        // 4. Update/complete second shift
        $this->actingAs($admin)->put("/admin/ledger/shifts/{$secondShift->id}", [
            'staff_id' => $staff2->id,
            'duty_in_at' => '2026-03-28 09:00:00',
            'duty_out_at' => '2026-04-07 09:00:00',
            'duty_days_display' => '10 days',
            'duty_days_count' => 10,
            'shift_salary' => 10000,
            'shift_status' => 'completed',
        ])->assertRedirect();

        $this->assertDatabaseHas('billing_accounts', [
            'service_booking_id' => $booking->id,
            'total_staff_salary' => 20000,
        ]);

        // 5. Record customer balance & staff salary payout & food allowance
        $this->actingAs($admin)->post("/admin/ledger/bookings/{$booking->id}/payments", [
            'entry_type' => 'CUSTOMER_PAYMENT',
            'amount' => 17000,
            'payment_method' => 'GPAY',
            'transaction_date' => '2026-04-07',
            'staff_id' => $staff2->id,
            'reference_note' => 'Final GPay settlement',
        ])->assertRedirect();

        $this->assertDatabaseHas('accounting_ledger_entries', [
            'service_booking_id' => $booking->id,
            'entry_type' => 'CUSTOMER_PAYMENT',
            'amount' => 17000,
            'staff_id' => null,
        ]);

        $this->actingAs($admin)->post("/admin/ledger/bookings/{$booking->id}/payments", [
            'entry_type' => 'STAFF_SALARY_PAYOUT',
            'amount' => 18500,
            'payment_method' => 'CASH',
            'transaction_date' => '2026-04-07',
            'staff_id' => $staff2->id,
        ])->assertRedirect();

        $this->actingAs($admin)->post("/admin/ledger/bookings/{$booking->id}/payments", [
            'entry_type' => 'FOOD_ALLOWANCE',
            'amount' => 500,
            'payment_method' => 'CASH',
            'transaction_date' => '2026-04-07',
            'staff_id' => $staff2->id,
        ])->assertRedirect();

        $this->assertDatabaseHas('billing_accounts', [
            'service_booking_id' => $booking->id,
            'customer_paid_total' => 22000,
            'staff_paid_total' => 20000,
            'food_amount' => 500,
            'billing_status' => 'fully_settled',
        ]);

        // 6. Export CSV routes
        $this->actingAs($admin)->get('/admin/ledger/export')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/accounting/export')->assertStatus(200);

        // 7. Delete booking
        $this->actingAs($admin)->delete("/admin/ledger/bookings/{$booking->id}")
            ->assertRedirect('/admin/ledger');
        $this->assertDatabaseMissing('service_bookings', ['id' => $booking->id]);
    }

    public function test_admin_can_manage_staff_and_patients(): void
    {
        $admin = User::factory()->create();

        $this->actingAs($admin)->post('/admin/staff', [
            'name' => 'Anitha Kottayam',
            'gender' => 'female',
            'phone' => '9847001122',
            'district' => 'Kottayam',
            'role_type' => 'home_nurse',
        ])->assertRedirect('/admin/staff');

        $staff = Staff::where('name', 'Anitha Kottayam')->firstOrFail();

        $this->actingAs($admin)->put("/admin/staff/{$staff->id}", [
            'name' => 'Anitha M',
            'gender' => 'female',
            'phone' => '9847001199',
            'district' => 'Kottayam',
            'role_type' => 'staff_nurse',
            'is_active' => false,
        ])->assertRedirect('/admin/staff');

        $this->assertDatabaseHas('staff', [
            'id' => $staff->id,
            'name' => 'Anitha M',
            'is_active' => false,
        ]);

        $patient = Patient::create([
            'name' => 'Mathew',
            'gender' => 'male',
            'age' => 70,
            'category' => 'elderly_care',
            'city_area' => 'Aluva',
        ]);

        $this->actingAs($admin)->put("/admin/patients/{$patient->id}", [
            'name' => 'Mathew Thomas',
            'gender' => 'male',
            'age' => 71,
            'category' => 'bed_ridden',
            'city_area' => 'Aluva West',
            'medical_notes' => 'Needs oxygen support',
        ])->assertRedirect();

        $this->actingAs($admin)->post("/admin/patients/{$patient->id}/contacts", [
            'name' => 'Rohan Mathew',
            'relationship' => 'son',
            'phone' => '9847556677',
        ])->assertRedirect();

        $this->assertDatabaseHas('patients', ['id' => $patient->id, 'name' => 'Mathew Thomas']);
        $this->assertDatabaseHas('patient_contacts', ['patient_id' => $patient->id, 'phone' => '9847556677']);
    }

    public function test_public_inquiry_and_admin_conversion_to_booking(): void
    {
        $admin = User::factory()->create();
        $staff = Staff::create([
            'name' => 'Sunil TVM',
            'phone' => '7592029072',
            'district' => 'TVM',
            'role_type' => 'home_nurse',
            'is_active' => true,
        ]);

        $this->post('/inquiries', [
            'name' => 'Thomas Varghese',
            'phone' => '9847998877',
            'service_needed' => 'Home Nurse Service',
            'patient_gender' => 'male',
            'patient_age' => 74,
            'location' => 'Vyttila, Ernakulam',
            'message' => 'Need 24h nurse for father.',
        ])->assertRedirect();

        $inquiry = ServiceInquiry::where('phone', '9847998877')->firstOrFail();

        $this->actingAs($admin)->patch("/admin/inquiries/{$inquiry->id}/status", [
            'status' => 'contacted',
        ])->assertRedirect();
        $this->assertDatabaseHas('service_inquiries', ['id' => $inquiry->id, 'status' => 'contacted']);

        $this->actingAs($admin)->post("/admin/inquiries/{$inquiry->id}/convert", [
            'patient_name' => 'Varghese Sr',
            'patient_gender' => 'male',
            'patient_age' => 74,
            'bystander_name' => 'Thomas Varghese',
            'bystander_phone' => '9847998877',
            'service_type' => 'home_care',
            'location_name' => 'Vyttila, Ernakulam',
            'duty_start_date' => '2026-12-02',
            'staff_id' => $staff->id,
            'duty_days_display' => '28 days',
            'shift_salary' => 23000,
            'office_charge' => 2000,
            'total_customer_charge' => 25000,
            'customer_advance_paid' => 3000,
        ])->assertRedirect('/admin/ledger');

        $this->assertDatabaseHas('service_inquiries', ['id' => $inquiry->id, 'status' => 'converted']);
        $this->assertDatabaseHas('patients', ['name' => 'Varghese Sr']);
        $this->assertDatabaseHas('service_bookings', ['care_of' => 'Website Lead']);
    }

    public function test_shift_handover_recalculates_previous_active_shift_salary_from_before_rate(): void
    {
        $admin = User::factory()->create();
        $nurseA = Staff::create([
            'name' => 'Nurse Alpha',
            'phone' => '9847000001',
            'district' => 'Ernakulam',
            'role_type' => 'staff_nurse',
            'is_active' => true,
        ]);
        $nurseB = Staff::create([
            'name' => 'Nurse Beta',
            'phone' => '9847000002',
            'district' => 'Thrissur',
            'role_type' => 'staff_nurse',
            'is_active' => true,
        ]);

        // Created for 20 days @ Rs 20,000 (Rs 1,000/day)
        $this->actingAs($admin)->post('/admin/ledger/bookings', [
            'patient_name' => 'Joseph Kurian',
            'patient_gender' => 'male',
            'bystander_name' => 'Mary Joseph',
            'bystander_phone' => '9847123456',
            'service_type' => 'home_care',
            'location_name' => 'Aluva Home',
            'duty_start_date' => '2026-04-01',
            'staff_id' => $nurseA->id,
            'duty_in_time' => '09:00',
            'duty_days_display' => '20 days',
            'duty_days_count' => 20,
            'shift_salary' => 20000,
            'office_charge' => 2000,
            'total_customer_charge' => 22000,
        ])->assertRedirect('/admin/ledger');

        $booking = ServiceBooking::where('location_name', 'Aluva Home')->firstOrFail();

        // Hand over after 6 days (2026-04-07 09:00) to Nurse B for the remaining 14 days
        $this->actingAs($admin)->post("/admin/ledger/bookings/{$booking->id}/shifts", [
            'staff_id' => $nurseB->id,
            'duty_in_at' => '2026-04-07 09:00:00',
            'duty_days_display' => '14 days',
            'duty_days_count' => 14,
            'shift_salary' => 14000,
            'close_previous_shift' => true,
        ])->assertRedirect();

        $firstShift = DutyShift::where('service_booking_id', $booking->id)
            ->where('staff_id', $nurseA->id)
            ->firstOrFail();

        $this->assertEquals('handed_over', $firstShift->shift_status);
        $this->assertEquals('6 days', $firstShift->duty_days_display);
        $this->assertEquals(6.0, (float) $firstShift->duty_days_count);
        $this->assertEquals(6000.0, (float) $firstShift->shift_salary);

        $this->assertDatabaseHas('billing_accounts', [
            'service_booking_id' => $booking->id,
            'total_staff_salary' => 20000,
        ]);

        // Date-only shift update (without time component)
        $secondShift = DutyShift::where('service_booking_id', $booking->id)
            ->where('staff_id', $nurseB->id)
            ->firstOrFail();

        $this->actingAs($admin)->put("/admin/ledger/shifts/{$secondShift->id}", [
            'staff_id' => $nurseB->id,
            'duty_in_at' => '2026-04-07',
            'duty_out_at' => '2026-04-12',
            'duty_days_display' => '5 days',
            'duty_days_count' => 5,
            'shift_salary' => 5000,
            'shift_status' => 'completed',
        ])->assertRedirect();

        $this->assertEquals('2026-04-07', $secondShift->fresh()->duty_in_at->format('Y-m-d'));
        $this->assertEquals('2026-04-12', $secondShift->fresh()->duty_out_at->format('Y-m-d'));
        $this->assertDatabaseHas('billing_accounts', [
            'service_booking_id' => $booking->id,
            'total_staff_salary' => 11000,
        ]);
    }

    public function test_date_only_shift_handover_calculates_exact_calendar_days(): void
    {
        $admin = User::factory()->create();
        $nurseA = Staff::create([
            'name' => 'Date Nurse A',
            'phone' => '9847000011',
            'district' => 'Ernakulam',
            'role_type' => 'staff_nurse',
            'is_active' => true,
        ]);
        $nurseB = Staff::create([
            'name' => 'Date Nurse B',
            'phone' => '9847000012',
            'district' => 'Ernakulam',
            'role_type' => 'staff_nurse',
            'is_active' => true,
        ]);

        $this->actingAs($admin)->post('/admin/ledger/bookings', [
            'patient_name' => 'Paul Thomas',
            'patient_gender' => 'male',
            'bystander_name' => 'Annie Paul',
            'bystander_phone' => '9847123999',
            'service_type' => 'hospital_duty',
            'location_name' => 'GMC Kalamassery',
            'duty_start_date' => '2026-05-01',
            'staff_id' => $nurseA->id,
            'duty_days_display' => '10 days',
            'duty_days_count' => 10,
            'shift_salary' => 10000,
            'office_charge' => 1500,
            'total_customer_charge' => 11500,
        ])->assertRedirect('/admin/ledger');

        $booking = ServiceBooking::where('care_of', null)->whereHas('patient', fn ($q) => $q->where('name', 'Paul Thomas'))->firstOrFail();

        // Date-only handover on 2026-05-05 -> exact 4 days worked = 4000
        $this->actingAs($admin)->post("/admin/ledger/bookings/{$booking->id}/shifts", [
            'staff_id' => $nurseB->id,
            'duty_in_at' => '2026-05-05',
            'duty_days_display' => '6 days',
            'duty_days_count' => 6,
            'shift_salary' => 6000,
            'close_previous_shift' => true,
        ])->assertRedirect();

        $firstShift = DutyShift::where('service_booking_id', $booking->id)->where('staff_id', $nurseA->id)->firstOrFail();
        $this->assertEquals('4 days', $firstShift->duty_days_display);
        $this->assertEquals(4.0, (float) $firstShift->duty_days_count);
        $this->assertEquals(4000.0, (float) $firstShift->shift_salary);
        $this->assertDatabaseHas('billing_accounts', [
            'service_booking_id' => $booking->id,
            'total_staff_salary' => 10000,
        ]);
    }

    public function test_admin_can_view_html_blade_print_pages_with_filters_and_back_button(): void
    {
        $admin = User::factory()->create();
        $nurse = Staff::create([
            'name' => 'Print Test Nurse',
            'phone' => '9847555111',
            'district' => 'Ernakulam',
            'role_type' => 'staff_nurse',
            'is_active' => true,
        ]);

        $this->actingAs($admin)->post('/admin/ledger/bookings', [
            'patient_name' => 'Included Print Patient',
            'patient_gender' => 'female',
            'bystander_name' => 'Bystander One',
            'bystander_phone' => '9847555222',
            'service_type' => 'hospital_duty',
            'location_name' => 'GMC Kalamassery',
            'ward' => 'Ward 3',
            'duty_start_date' => '2026-06-05',
            'staff_id' => $nurse->id,
            'duty_days_display' => '5 days',
            'duty_days_count' => 5,
            'shift_salary' => 5000,
            'office_charge' => 1000,
            'total_customer_charge' => 6000,
        ])->assertRedirect('/admin/ledger');

        $this->actingAs($admin)->post('/admin/ledger/bookings', [
            'patient_name' => 'Excluded Print Patient',
            'patient_gender' => 'male',
            'bystander_name' => 'Bystander Two',
            'bystander_phone' => '9847555333',
            'service_type' => 'home_care',
            'location_name' => 'Aluva Residence',
            'duty_start_date' => '2026-05-01',
            'staff_id' => $nurse->id,
            'duty_days_display' => '3 days',
            'duty_days_count' => 3,
            'shift_salary' => 3000,
            'office_charge' => 500,
            'total_customer_charge' => 3500,
        ])->assertRedirect('/admin/ledger');

        $includedBooking = ServiceBooking::whereHas('patient', fn ($q) => $q->where('name', 'Included Print Patient'))->firstOrFail();

        $this->actingAs($admin)->post("/admin/ledger/bookings/{$includedBooking->id}/payments", [
            'entry_type' => 'CUSTOMER_PAYMENT',
            'amount' => 4500,
            'payment_method' => 'GPAY',
            'transaction_date' => '2026-06-06',
            'reference_note' => 'Matched GPay Receipt',
        ])->assertRedirect();

        $this->actingAs($admin)->post("/admin/ledger/bookings/{$includedBooking->id}/payments", [
            'entry_type' => 'CUSTOMER_PAYMENT',
            'amount' => 1500,
            'payment_method' => 'GPAY',
            'transaction_date' => '2026-05-15',
            'reference_note' => 'Previous Month GPay Receipt',
        ])->assertRedirect();

        $this->actingAs($admin)->post("/admin/ledger/bookings/{$includedBooking->id}/payments", [
            'entry_type' => 'STAFF_SALARY_PAYOUT',
            'amount' => 2500,
            'payment_method' => 'CASH',
            'transaction_date' => '2026-06-06',
            'staff_id' => $nurse->id,
            'reference_note' => 'Excluded Cash Advance',
        ])->assertRedirect();

        $expectedLedgerBackUrl = route('admin.ledger.index', [
            'month' => '2026-06',
            'type' => 'hospital_duty',
        ]);

        $ledgerPrintResponse = $this->actingAs($admin)->get('/admin/ledger/print?month=2026-06&type=hospital_duty');
        $ledgerPrintResponse->assertStatus(200)
            ->assertViewIs('print.ledger')
            ->assertSee('Duty &amp; Booking Register', false)
            ->assertSee('Period: Jun 2026')
            ->assertSee('id="print-month-select"', false)
            ->assertSee('value="2026-06" selected', false)
            ->assertSee('name="type" value="hospital_duty"', false)
            ->assertSee('Back to Ledger')
            ->assertSee('href="'.e($expectedLedgerBackUrl).'"', false)
            ->assertSee('Included Print Patient')
            ->assertSee('Print Test Nurse')
            ->assertDontSee('Excluded Print Patient');

        $expectedAccountingBackUrl = route('admin.accounting.index', [
            'month' => '2026-06',
            'flow' => 'CREDIT',
            'method' => 'GPAY',
        ]);

        $this->actingAs($admin)->get('/admin/accounting?month=2026-06')->assertStatus(200);

        $accountingPrintResponse = $this->actingAs($admin)->get('/admin/accounting/print?month=2026-06&flow=CREDIT&method=GPAY');
        $accountingPrintResponse->assertStatus(200)
            ->assertViewIs('print.accounting')
            ->assertSee('Accounting Cashbook &amp; Journal', false)
            ->assertSee('Period: Jun 2026')
            ->assertSee('id="print-month-select"', false)
            ->assertSee('value="2026-06" selected', false)
            ->assertSee('name="flow" value="CREDIT"', false)
            ->assertSee('name="method" value="GPAY"', false)
            ->assertSee('Back to Cashbook')
            ->assertSee('href="'.e($expectedAccountingBackUrl).'"', false)
            ->assertSee('Matched GPay Receipt')
            ->assertDontSee('Previous Month GPay Receipt')
            ->assertDontSee('Excluded Cash Advance');
    }

    public function test_closing_booking_early_recalculates_shift_and_prevents_bill_below_paid_amount(): void
    {
        $admin = User::factory()->create();
        $nurse = Staff::create([
            'name' => 'Early Close Nurse',
            'phone' => '9847888999',
            'district' => 'Ernakulam',
            'role_type' => 'staff_nurse',
            'is_active' => true,
        ]);

        $this->actingAs($admin)->post('/admin/ledger/bookings', [
            'patient_name' => 'Early Close Patient',
            'patient_gender' => 'male',
            'bystander_name' => 'Caregiver One',
            'bystander_phone' => '9847777666',
            'service_type' => 'home_care',
            'location_name' => 'Kakkanad',
            'duty_start_date' => '2026-07-01',
            'package_duration_days' => 10,
            'staff_id' => $nurse->id,
            'duty_days_display' => '10 days',
            'duty_days_count' => 10,
            'shift_salary' => 10000,
            'office_charge' => 2000,
            'total_customer_charge' => 12000,
            'customer_advance_paid' => 7000,
        ])->assertRedirect('/admin/ledger');

        $booking = ServiceBooking::whereHas('patient', fn ($q) => $q->where('name', 'Early Close Patient'))->firstOrFail();

        // Trying to reduce Total Bill below already paid ₹7,000 must fail validation
        $this->actingAs($admin)->from('/admin/ledger')->put("/admin/ledger/bookings/{$booking->id}", [
            'patient_name' => 'Early Close Patient',
            'patient_gender' => 'male',
            'bystander_name' => 'Caregiver One',
            'bystander_phone' => '9847777666',
            'service_type' => 'home_care',
            'location_name' => 'Kakkanad',
            'duty_start_date' => '2026-07-01',
            'duty_end_date' => '2026-07-05',
            'status' => 'completed',
            'total_customer_charge' => 5000,
            'office_charge' => 2000,
        ])->assertSessionHasErrors('total_customer_charge');

        $this->assertDatabaseHas('billing_accounts', [
            'service_booking_id' => $booking->id,
            'total_customer_charge' => 12000,
        ]);

        // Closing after 4 days with total bill >= already paid (₹7,000) succeeds & recalculates active shift
        $this->actingAs($admin)->put("/admin/ledger/bookings/{$booking->id}", [
            'patient_name' => 'Early Close Patient',
            'patient_gender' => 'male',
            'bystander_name' => 'Caregiver One',
            'bystander_phone' => '9847777666',
            'service_type' => 'home_care',
            'location_name' => 'Kakkanad',
            'duty_start_date' => '2026-07-01',
            'duty_end_date' => '2026-07-05',
            'status' => 'completed',
            'total_customer_charge' => 7000,
            'office_charge' => 2000,
        ])->assertRedirect();

        $shift = DutyShift::where('service_booking_id', $booking->id)->firstOrFail();
        $this->assertEquals('completed', $shift->shift_status);
        $this->assertEquals(4.0, (float) $shift->duty_days_count);
        $this->assertEquals('4 days', $shift->duty_days_display);
        $this->assertEquals(4000.0, (float) $shift->shift_salary);

        $this->assertDatabaseHas('billing_accounts', [
            'service_booking_id' => $booking->id,
            'total_customer_charge' => 7000,
            'total_staff_salary' => 4000,
        ]);
    }

    public function test_new_booking_syncs_package_duration_days_from_duty_days(): void
    {
        $admin = User::factory()->create();
        $nurse = Staff::create([
            'name' => 'Two Day Nurse',
            'phone' => '9847111999',
            'district' => 'Ernakulam',
            'role_type' => 'staff_nurse',
            'is_active' => true,
        ]);

        $this->actingAs($admin)->post('/admin/ledger/bookings', [
            'patient_name' => 'Two Day Patient',
            'patient_gender' => 'female',
            'bystander_name' => 'Bystander Two Days',
            'bystander_phone' => '9847222888',
            'service_type' => 'hospital_duty',
            'location_name' => 'GMC Kalamassery',
            'duty_start_date' => '2026-08-01',
            'package_duration_days' => 28,
            'staff_id' => $nurse->id,
            'duty_days_display' => '2 days',
            'duty_days_count' => 2,
            'shift_salary' => 2000,
            'office_charge' => 500,
            'total_customer_charge' => 2500,
        ])->assertRedirect('/admin/ledger');

        $booking = ServiceBooking::whereHas('patient', fn ($q) => $q->where('name', 'Two Day Patient'))->firstOrFail();
        $this->assertEquals(2, (int) $booking->package_duration_days);
    }

    public function test_relative_name_and_phone_can_be_saved_and_updated_via_booking_modals(): void
    {
        $admin = User::factory()->create();
        $nurse = Staff::create([
            'name' => 'Relative Modal Nurse',
            'phone' => '9847333444',
            'district' => 'Ernakulam',
            'role_type' => 'staff_nurse',
            'is_active' => true,
        ]);

        $this->actingAs($admin)->post('/admin/ledger/bookings', [
            'patient_name' => 'Relative Test Patient',
            'patient_gender' => 'male',
            'bystander_name' => 'Primary Bystander',
            'bystander_phone' => '9847000111',
            'relative_name' => 'Suresh Kumar',
            'relative_phone' => '9847000222',
            'service_type' => 'home_care',
            'location_name' => 'Edappally',
            'duty_start_date' => '2026-09-01',
            'staff_id' => $nurse->id,
            'duty_days_display' => '5 days',
            'duty_days_count' => 5,
            'shift_salary' => 5000,
            'office_charge' => 1000,
            'total_customer_charge' => 6000,
        ])->assertRedirect('/admin/ledger');

        $booking = ServiceBooking::whereHas('patient', fn ($q) => $q->where('name', 'Relative Test Patient'))->firstOrFail();

        $this->assertDatabaseHas('patient_contacts', [
            'patient_id' => $booking->patient_id,
            'name' => 'Suresh Kumar',
            'relationship' => 'relative',
            'phone' => '9847000222',
            'is_primary' => false,
        ]);

        $this->actingAs($admin)->put("/admin/ledger/bookings/{$booking->id}", [
            'patient_name' => 'Relative Test Patient',
            'patient_gender' => 'male',
            'bystander_name' => 'Primary Bystander',
            'bystander_phone' => '9847000111',
            'relative_name' => 'Ramesh Kumar',
            'relative_phone' => '9847000333',
            'service_type' => 'home_care',
            'location_name' => 'Edappally',
            'duty_start_date' => '2026-09-01',
            'status' => 'active',
            'total_customer_charge' => 6000,
            'office_charge' => 1000,
        ])->assertRedirect();

        $this->assertDatabaseHas('patient_contacts', [
            'patient_id' => $booking->patient_id,
            'name' => 'Ramesh Kumar',
            'relationship' => 'relative',
            'phone' => '9847000333',
            'is_primary' => false,
        ]);

        $this->actingAs($admin)->get('/admin/ledger/print?month=2026-09')
            ->assertStatus(200)
            ->assertSee('Ramesh Kumar')
            ->assertSee('9847000333');
    }

    public function test_patient_weight_is_saved_updated_and_printed(): void
    {
        $admin = User::factory()->create();
        $nurse = Staff::create([
            'name' => 'Weight Nurse',
            'phone' => '9847666555',
            'district' => 'Ernakulam',
            'role_type' => 'staff_nurse',
            'is_active' => true,
        ]);

        $this->actingAs($admin)->post('/admin/ledger/bookings', [
            'patient_name' => 'Weight Test Patient',
            'patient_gender' => 'female',
            'patient_age' => 70,
            'patient_weight' => 64.5,
            'bystander_name' => 'Weight Bystander',
            'bystander_phone' => '9847000444',
            'service_type' => 'hospital_duty',
            'location_name' => 'GMC Kalamassery',
            'duty_start_date' => '2026-10-01',
            'staff_id' => $nurse->id,
            'duty_days_display' => '5 days',
            'duty_days_count' => 5,
            'shift_salary' => 5000,
            'office_charge' => 1000,
            'total_customer_charge' => 6000,
        ])->assertRedirect('/admin/ledger');

        $booking = ServiceBooking::whereHas('patient', fn ($q) => $q->where('name', 'Weight Test Patient'))->firstOrFail();

        $this->assertDatabaseHas('patients', [
            'id' => $booking->patient_id,
            'weight' => 64.5,
        ]);

        $this->actingAs($admin)->put("/admin/ledger/bookings/{$booking->id}", [
            'patient_name' => 'Weight Test Patient',
            'patient_gender' => 'female',
            'patient_age' => 70,
            'patient_weight' => 62,
            'bystander_name' => 'Weight Bystander',
            'bystander_phone' => '9847000444',
            'service_type' => 'hospital_duty',
            'location_name' => 'GMC Kalamassery',
            'duty_start_date' => '2026-10-01',
            'status' => 'active',
            'total_customer_charge' => 6000,
            'office_charge' => 1000,
        ])->assertRedirect();

        $this->assertDatabaseHas('patients', [
            'id' => $booking->patient_id,
            'weight' => 62.0,
        ]);

        $this->actingAs($admin)->get('/admin/ledger/print?month=2026-10')
            ->assertStatus(200)
            ->assertSee('62 kg');
    }

    public function test_admin_actions_record_audit_logs_and_are_filterable(): void
    {
        $admin = User::factory()->create(['name' => 'Audit Admin']);
        $nurse = Staff::create([
            'name' => 'Audit Nurse',
            'phone' => '9847999000',
            'district' => 'Ernakulam',
            'role_type' => 'staff_nurse',
            'is_active' => true,
        ]);

        $this->actingAs($admin)->post('/admin/ledger/bookings', [
            'patient_name' => 'Audit Patient',
            'patient_gender' => 'male',
            'bystander_name' => 'Audit Bystander',
            'bystander_phone' => '9847000777',
            'service_type' => 'hospital_duty',
            'location_name' => 'GMC Kalamassery',
            'duty_start_date' => '2026-11-01',
            'staff_id' => $nurse->id,
            'duty_days_display' => '5 days',
            'duty_days_count' => 5,
            'shift_salary' => 5000,
            'office_charge' => 1000,
            'total_customer_charge' => 6000,
        ])->assertRedirect('/admin/ledger');

        $booking = ServiceBooking::whereHas('patient', fn ($q) => $q->where('name', 'Audit Patient'))->firstOrFail();

        $this->actingAs($admin)->put("/admin/ledger/bookings/{$booking->id}", [
            'patient_name' => 'Audit Patient',
            'patient_gender' => 'male',
            'bystander_name' => 'Audit Bystander',
            'bystander_phone' => '9847000777',
            'service_type' => 'hospital_duty',
            'location_name' => 'GMC Kalamassery',
            'ward' => 'ICU 2',
            'duty_start_date' => '2026-11-01',
            'duty_end_date' => '2026-11-06',
            'status' => 'completed',
            'total_customer_charge' => 5500,
            'office_charge' => 1000,
        ])->assertRedirect();

        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'user_name' => 'Audit Admin',
            'action' => 'booking.created',
            'module' => 'booking',
            'auditable_type' => 'ServiceBooking',
            'auditable_id' => $booking->id,
        ]);

        $updateLog = AuditLog::where('action', 'booking.updated')
            ->where('auditable_id', $booking->id)
            ->firstOrFail();

        $this->assertSame('active', $updateLog->old_values['status']);
        $this->assertSame('completed', $updateLog->new_values['status']);
        $this->assertSame(5500, (int) $updateLog->new_values['total_customer_charge']);
        $this->assertArrayNotHasKey('location_name', $updateLog->new_values);

        $this->actingAs($admin)->get('/admin/audit-logs?module=booking&search=Audit%20Patient')
            ->assertStatus(200);
    }
}
