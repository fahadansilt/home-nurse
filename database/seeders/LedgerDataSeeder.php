<?php

namespace Database\Seeders;

use App\Models\AccountingLedgerEntry;
use App\Models\BillingAccount;
use App\Models\DutyShift;
use App\Models\Hospital;
use App\Models\Patient;
use App\Models\PatientContact;
use App\Models\ServiceBooking;
use App\Models\ServiceInquiry;
use App\Models\Staff;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class LedgerDataSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Create Default Admin User
        User::updateOrCreate(
            ['email' => 'admin@karuthalcare.com'],
            [
                'name' => 'Admin Karuthal Care',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
            ]
        );

        // 2. Common Hospitals and Locations
        $hospitalsData = [
            ['name' => 'Government Medical College (GMC)', 'type' => 'hospital', 'area' => 'Kalamassery', 'contact_number' => '0484-2754400'],
            ['name' => 'Amrita Institute of Medical Sciences (AIMS)', 'type' => 'hospital', 'area' => 'Edappally', 'contact_number' => '0484-2851234'],
            ['name' => 'Rajagiri Hospital', 'type' => 'hospital', 'area' => 'Chunangamvely, Aluva', 'contact_number' => '0484-2905000'],
            ['name' => 'Sunrise Hospital', 'type' => 'hospital', 'area' => 'Kakkanad', 'contact_number' => '0484-2428920'],
            ['name' => 'Lissie Hospital', 'type' => 'hospital', 'area' => 'Ernakulam Town', 'contact_number' => '0484-2402044'],
            ['name' => 'Little Flower (LF) Hospital', 'type' => 'hospital', 'area' => 'Angamaly', 'contact_number' => '0484-2675000'],
            ['name' => 'MOSC Medical College Hospital', 'type' => 'hospital', 'area' => 'Kolenchery', 'contact_number' => '0484-2885000'],
            ['name' => 'Ernakulam Medical Centre (EMC)', 'type' => 'hospital', 'area' => 'Palarivattom', 'contact_number' => '0484-2807100'],
            ['name' => 'Kottayam Medical College (MCH)', 'type' => 'hospital', 'area' => 'Kottayam', 'contact_number' => '0481-2597311'],
            ['name' => 'General Hospital (GH)', 'type' => 'hospital', 'area' => 'Ernakulam', 'contact_number' => '0484-2361251'],
            ['name' => 'SNIMS Hospital', 'type' => 'hospital', 'area' => 'North Paravoor', 'contact_number' => '0484-2440000'],
            ['name' => 'MAJ Hospital', 'type' => 'hospital', 'area' => 'Edappally', 'contact_number' => '0484-2800400'],
            ['name' => 'Indira Gandhi Co-op Hospital', 'type' => 'hospital', 'area' => 'Kadavanthra', 'contact_number' => '0484-2204561'],
            ['name' => 'Kinder Hospital', 'type' => 'hospital', 'area' => 'Cheranalloor', 'contact_number' => '0484-2800333'],
            ['name' => 'Home Care - Vyttila', 'type' => 'home_care_area', 'area' => 'Vyttila, Kochi', 'contact_number' => null],
            ['name' => 'Home Care - Pookattupady', 'type' => 'home_care_area', 'area' => 'Pookattupady, Ernakulam', 'contact_number' => null],
            ['name' => 'Home Care - Paravoor', 'type' => 'home_care_area', 'area' => 'North Paravoor', 'contact_number' => null],
            ['name' => 'Home Care - Aluva', 'type' => 'home_care_area', 'area' => 'Aluva', 'contact_number' => null],
            ['name' => 'Home Care - Kalamassery / HMT', 'type' => 'home_care_area', 'area' => 'Kalamassery', 'contact_number' => null],
            ['name' => 'Home Care - Kakkanad', 'type' => 'home_care_area', 'area' => 'Kakkanad', 'contact_number' => null],
        ];

        $hospitalsMap = [];
        foreach ($hospitalsData as $h) {
            $created = Hospital::updateOrCreate(['name' => $h['name']], $h);
            $hospitalsMap[$h['name']] = $created->id;
        }

        // Helper to find or create staff
        $staffCache = [];
        $getStaff = function (string $name, ?string $place = null, ?string $phone = null) use (&$staffCache) {
            $key = strtolower(trim($name));
            if (isset($staffCache[$key])) {
                return $staffCache[$key];
            }

            $staff = Staff::firstOrCreate(
                ['name' => trim($name)],
                [
                    'phone' => $phone ? preg_replace('/[^0-9]/', '', $phone) : '9847000000',
                    'district' => $place ?? 'Ernakulam',
                    'gender' => str_contains(strtolower($name), 'babu') || str_contains(strtolower($name), 'sunil') || str_contains(strtolower($name), 'joyi') || str_contains(strtolower($name), 'faisal') ? 'male' : 'female',
                    'role_type' => 'staff_nurse',
                    'is_active' => true,
                ]
            );
            $staffCache[$key] = $staff;

            return $staff;
        };

        // 3. Process historical cases and normalize cleanly
        $cases = [
            // March 2026
            [
                'code' => 'KC-2026-03-01',
                'patient' => ['name' => 'Sajan', 'gender' => 'male', 'age' => 52, 'category' => 'general_care'],
                'contact' => ['name' => 'Sajan Family', 'rel' => 'self', 'phone' => '9496496349'],
                'service_type' => 'hospital_duty',
                'location' => 'GMC Kalamassery',
                'hospital_id' => $hospitalsMap['Government Medical College (GMC)'] ?? null,
                'ward' => 'Bance',
                'care_of' => null,
                'duty_start' => '2026-03-18',
                'duty_end' => '2026-03-24',
                'status' => 'completed',
                'billing' => ['package' => 6000, 'office' => 1500, 'salary' => 4500, 'cust_paid' => 6000, 'staff_paid' => 4500],
                'shifts' => [
                    ['staff' => 'Mini', 'place' => 'Ernakulam', 'phone' => '7306568347', 'in' => '2026-03-18 16:00:00', 'out' => '2026-03-24 16:00:00', 'days_str' => '6 days', 'days' => 6, 'salary' => 4500, 'adv' => 1000],
                ],
            ],
            [
                'code' => 'KC-2026-03-02',
                'patient' => ['name' => 'Antony', 'gender' => 'male', 'age' => 71, 'category' => 'elderly_care'],
                'contact' => ['name' => 'Antony Bystander', 'rel' => 'family', 'phone' => '8891175522'],
                'service_type' => 'home_care',
                'location' => 'Home - Vyttila',
                'hospital_id' => $hospitalsMap['Home Care - Vyttila'] ?? null,
                'ward' => 'Bed Patient',
                'care_of' => null,
                'duty_start' => '2026-03-04',
                'duty_end' => '2026-05-31',
                'status' => 'completed',
                'billing' => ['package' => 69000, 'office' => 6000, 'salary' => 63000, 'cust_paid' => 69000, 'staff_paid' => 63000],
                'shifts' => [
                    ['staff' => 'Sunu', 'place' => 'Kollam', 'phone' => '7012412336', 'in' => '2026-03-12 09:00:00', 'out' => '2026-03-23 09:00:00', 'days_str' => '11 days', 'days' => 11, 'salary' => 9900, 'adv' => 3500],
                    ['staff' => 'Rajappan', 'place' => 'Idukki', 'phone' => '6235461068', 'in' => '2026-03-23 09:30:00', 'out' => '2026-04-07 20:00:00', 'days_str' => '15 days', 'days' => 15, 'salary' => 15500, 'adv' => 5000],
                    ['staff' => 'Faisal', 'place' => 'Palakkad', 'phone' => '7559082125', 'in' => '2026-04-09 14:00:00', 'out' => '2026-04-21 20:04:00', 'days_str' => '12 1/5 days', 'days' => 12.2, 'salary' => 11300, 'adv' => 500],
                    ['staff' => 'Santosh', 'place' => 'Malappuram', 'phone' => '9895063692', 'in' => '2026-04-21 05:00:00', 'out' => '2026-04-27 05:00:00', 'days_str' => '6 days', 'days' => 6, 'salary' => 5400, 'adv' => 1200],
                    ['staff' => 'Gireesh', 'place' => 'Ernakulam', 'phone' => '9074534838', 'in' => '2026-05-12 11:00:00', 'out' => '2026-05-23 15:30:00', 'days_str' => '11 days', 'days' => 11, 'salary' => 7800, 'adv' => 1000],
                ],
            ],
            [
                'code' => 'KC-2026-03-03',
                'patient' => ['name' => 'Shamsira', 'gender' => 'female', 'age' => 34, 'category' => 'delivery_maternity'],
                'contact' => ['name' => 'Shamsira Family', 'rel' => 'husband', 'phone' => '9995599214'],
                'service_type' => 'hospital_duty',
                'location' => 'Futurece Hospital',
                'ward' => 'Maternity',
                'care_of' => null,
                'duty_start' => '2026-03-08',
                'duty_end' => '2026-03-17',
                'status' => 'completed',
                'billing' => ['package' => 10500, 'office' => 2000, 'salary' => 8500, 'cust_paid' => 10500, 'staff_paid' => 8500],
                'shifts' => [
                    ['staff' => 'Anna', 'place' => 'Thrissur', 'phone' => '9567949760', 'in' => '2026-03-08 17:30:00', 'out' => '2026-03-17 10:00:00', 'days_str' => '8 1/5 days', 'days' => 8.2, 'salary' => 8500, 'adv' => 2000],
                ],
            ],
            [
                'code' => 'KC-2026-03-04',
                'patient' => ['name' => 'Suhara', 'gender' => 'female', 'age' => 62, 'category' => 'general_care'],
                'contact' => ['name' => 'Suhara Bystander', 'rel' => 'daughter', 'phone' => '9497254301'],
                'service_type' => 'hospital_duty',
                'location' => 'GMC Kalamassery',
                'hospital_id' => $hospitalsMap['Government Medical College (GMC)'] ?? null,
                'ward' => 'F Ward',
                'care_of' => null,
                'duty_start' => '2026-03-09',
                'duty_end' => '2026-03-17',
                'status' => 'completed',
                'billing' => ['package' => 10500, 'office' => 2100, 'salary' => 8000, 'cust_paid' => 10500, 'staff_paid' => 8000],
                'shifts' => [
                    ['staff' => 'Amrita', 'place' => 'Kollam', 'phone' => '9072182940', 'in' => '2026-03-09 15:00:00', 'out' => '2026-03-17 15:30:00', 'days_str' => '8 days', 'days' => 8, 'salary' => 8000, 'adv' => 2100],
                ],
            ],
            // May 2026
            [
                'code' => 'KC-2026-05-01',
                'patient' => ['name' => 'Shibu Patient', 'gender' => 'male', 'age' => 68, 'category' => 'elderly_care'],
                'contact' => ['name' => 'Shibu', 'rel' => 'son', 'phone' => '6282962975'],
                'service_type' => 'home_care',
                'location' => 'Home - Pookattupady',
                'hospital_id' => $hospitalsMap['Home Care - Pookattupady'] ?? null,
                'ward' => 'Bed Patient',
                'care_of' => null,
                'duty_start' => '2026-05-02',
                'duty_end' => '2026-06-05',
                'status' => 'completed',
                'billing' => ['package' => 26000, 'office' => 3000, 'salary' => 23000, 'cust_paid' => 26000, 'staff_paid' => 23000],
                'shifts' => [
                    ['staff' => 'Jaisan', 'place' => 'Ernakulam', 'phone' => '9972066710', 'in' => '2026-05-02 09:00:00', 'out' => '2026-05-11 09:00:00', 'days_str' => '9 days', 'days' => 9, 'salary' => 7380, 'adv' => 2000],
                    ['staff' => 'Yoonus', 'place' => 'Ernakulam', 'phone' => '9846226087', 'in' => '2026-05-13 15:00:00', 'out' => '2026-05-22 09:00:00', 'days_str' => '8 1/5 days', 'days' => 8.2, 'salary' => 6900, 'adv' => 5000],
                    ['staff' => 'Sideek', 'place' => 'Ernakulam', 'phone' => '8129878422', 'in' => '2026-05-22 13:00:00', 'out' => '2026-06-05 13:00:00', 'days_str' => '14 days', 'days' => 14, 'salary' => 11300, 'adv' => 5500],
                ],
            ],
            // August 2026
            [
                'code' => 'KC-2026-08-01',
                'patient' => ['name' => 'Pavan Raj', 'gender' => 'male', 'age' => 45, 'category' => 'icu_critical'],
                'contact' => ['name' => 'Arunima', 'rel' => 'wife', 'phone' => '8714543898'],
                'service_type' => 'hospital_duty',
                'location' => 'GMC Kalamassery',
                'hospital_id' => $hospitalsMap['Government Medical College (GMC)'] ?? null,
                'ward' => 'ICU',
                'care_of' => null,
                'duty_start' => '2026-08-01',
                'duty_end' => '2026-08-08',
                'status' => 'completed',
                'billing' => ['package' => 7300, 'office' => 2000, 'salary' => 5300, 'cust_paid' => 7300, 'staff_paid' => 5300],
                'shifts' => [
                    ['staff' => 'Joyi', 'place' => 'Pallurutty', 'phone' => '8129962712', 'in' => '2026-08-02 07:30:00', 'out' => '2026-08-08 18:00:00', 'days_str' => '6 days', 'days' => 6, 'salary' => 5300, 'adv' => 2500],
                ],
            ],
            [
                'code' => 'KC-2026-08-02',
                'patient' => ['name' => 'Mary Sebastian', 'gender' => 'female', 'age' => 65, 'category' => 'general_care'],
                'contact' => ['name' => 'Ronisha', 'rel' => 'daughter', 'phone' => '9633032834', 'alt' => '9961628624'],
                'service_type' => 'hospital_duty',
                'location' => 'GMC Kalamassery',
                'hospital_id' => $hospitalsMap['Government Medical College (GMC)'] ?? null,
                'ward' => 'E Ward',
                'care_of' => null,
                'duty_start' => '2026-08-02',
                'duty_end' => '2026-08-05',
                'status' => 'completed',
                'billing' => ['package' => 5000, 'office' => 2000, 'salary' => 3000, 'cust_paid' => 5000, 'staff_paid' => 3000],
                'shifts' => [
                    ['staff' => 'Mini', 'place' => 'Ernakulam', 'phone' => '7306568347', 'in' => '2026-08-02 17:00:00', 'out' => '2026-08-05 18:00:00', 'days_str' => '3 days', 'days' => 3, 'salary' => 3000, 'adv' => 1000],
                ],
            ],
            [
                'code' => 'KC-2026-08-03',
                'patient' => ['name' => 'Ani Josap', 'gender' => 'female', 'age' => 78, 'category' => 'bed_ridden'],
                'contact' => ['name' => 'Susan Jorge', 'rel' => 'daughter', 'phone' => '8921581046'],
                'service_type' => 'home_care',
                'location' => 'Home - Kolenchery',
                'hospital_id' => $hospitalsMap['MOSC Medical College Hospital'] ?? null,
                'ward' => 'Bed-ridden Home Care',
                'care_of' => null,
                'duty_start' => '2026-08-04',
                'duty_end' => '2026-09-01',
                'status' => 'completed',
                'billing' => ['package' => 28000, 'office' => 2500, 'salary' => 26000, 'cust_paid' => 28000, 'staff_paid' => 26000],
                'shifts' => [
                    ['staff' => 'Mery', 'place' => 'Thodupuzha', 'phone' => '9539726208', 'in' => '2026-08-04 11:00:00', 'out' => '2026-09-01 11:00:00', 'days_str' => '28 days', 'days' => 28, 'salary' => 26000, 'adv' => 13000],
                ],
            ],
            [
                'code' => 'KC-2026-08-04',
                'patient' => ['name' => 'M Kuttishagaran', 'gender' => 'male', 'age' => 85, 'category' => 'elderly_care'],
                'contact' => ['name' => 'Ajeesh', 'rel' => 'son', 'phone' => '9847802861', 'alt' => '9744944244'],
                'service_type' => 'hospital_duty',
                'location' => 'GMC Kalamassery',
                'hospital_id' => $hospitalsMap['Government Medical College (GMC)'] ?? null,
                'ward' => 'D Ward',
                'care_of' => null,
                'duty_start' => '2026-08-04',
                'duty_end' => '2026-08-10',
                'status' => 'completed',
                'billing' => ['package' => 6500, 'office' => 1500, 'salary' => 5000, 'cust_paid' => 6500, 'staff_paid' => 5000],
                'shifts' => [
                    ['staff' => 'Geo', 'place' => 'Thrissur', 'phone' => '8943007058', 'in' => '2026-08-04 20:00:00', 'out' => '2026-08-10 17:00:00', 'days_str' => '6 days', 'days' => 6, 'salary' => 5000, 'adv' => 2000],
                ],
            ],
            [
                'code' => 'KC-2026-08-05',
                'patient' => ['name' => 'Hameed', 'gender' => 'male', 'age' => 54, 'category' => 'general_care'],
                'contact' => ['name' => 'Raheem', 'rel' => 'brother', 'phone' => '9995488627', 'alt' => '9895159450'],
                'service_type' => 'home_care',
                'location' => 'Home - HMT Kalamassery',
                'hospital_id' => $hospitalsMap['Home Care - Kalamassery / HMT'] ?? null,
                'ward' => 'Home Recovery',
                'care_of' => null,
                'duty_start' => '2026-08-12',
                'duty_end' => '2026-08-24',
                'status' => 'completed',
                'billing' => ['package' => 17500, 'office' => 2500, 'salary' => 15000, 'cust_paid' => 17500, 'staff_paid' => 15000],
                'shifts' => [
                    ['staff' => 'Shiju Chacko', 'place' => 'Idukki', 'phone' => '9846494761', 'in' => '2026-08-12 10:00:00', 'out' => '2026-08-24 10:00:00', 'days_str' => '12 days', 'days' => 12, 'salary' => 15000, 'adv' => 5000],
                ],
            ],
            // September 2026
            [
                'code' => 'KC-2026-09-01',
                'patient' => ['name' => 'Sarala Sleebachan', 'gender' => 'female', 'age' => 74, 'category' => 'elderly_care'],
                'contact' => ['name' => 'Sini', 'rel' => 'daughter', 'phone' => '9961708466', 'alt' => '7025602765'],
                'service_type' => 'hospital_duty',
                'location' => 'GMC Kalamassery',
                'hospital_id' => $hospitalsMap['Government Medical College (GMC)'] ?? null,
                'ward' => 'F Ward',
                'care_of' => null,
                'duty_start' => '2026-09-01',
                'duty_end' => '2026-09-04',
                'status' => 'completed',
                'billing' => ['package' => 4500, 'office' => 1500, 'salary' => 3000, 'cust_paid' => 4500, 'staff_paid' => 3000],
                'shifts' => [
                    ['staff' => 'Mini', 'place' => 'Ernakulam', 'phone' => '8590070239', 'in' => '2026-09-01 09:30:00', 'out' => '2026-09-04 13:00:00', 'days_str' => '3 days', 'days' => 3, 'salary' => 3000, 'adv' => 1000],
                ],
            ],
            [
                'code' => 'KC-2026-09-02',
                'patient' => ['name' => 'Jithin', 'gender' => 'male', 'age' => 41, 'category' => 'physiotherapy_support'],
                'contact' => ['name' => 'Antony', 'rel' => 'father', 'phone' => '8891175522'],
                'service_type' => 'home_care',
                'location' => 'Home - Vyttila',
                'hospital_id' => $hospitalsMap['Home Care - Vyttila'] ?? null,
                'ward' => 'Home Rehab',
                'care_of' => null,
                'duty_start' => '2026-09-01',
                'duty_end' => '2026-09-18',
                'status' => 'completed',
                'billing' => ['package' => 18300, 'office' => 3000, 'salary' => 15300, 'cust_paid' => 18300, 'staff_paid' => 15300],
                'shifts' => [
                    ['staff' => 'Yachathc', 'place' => 'Thrissur', 'phone' => '7306713507', 'in' => '2026-09-01 13:00:00', 'out' => '2026-09-18 15:30:00', 'days_str' => '17 days', 'days' => 17, 'salary' => 15300, 'adv' => 4000],
                ],
            ],
            [
                'code' => 'KC-2026-09-03',
                'patient' => ['name' => 'Zeenat', 'gender' => 'female', 'age' => 59, 'category' => 'bed_ridden'],
                'contact' => ['name' => 'Muhammad Sanoop', 'rel' => 'son', 'phone' => '9746991916', 'alt' => '9995844032'],
                'service_type' => 'home_care',
                'location' => 'Home - Varappuzha',
                'ward' => 'Bed-ridden 28 Days',
                'care_of' => null,
                'duty_start' => '2026-09-27',
                'duty_end' => '2026-10-25',
                'status' => 'completed',
                'billing' => ['package' => 31500, 'office' => 3500, 'salary' => 28000, 'cust_paid' => 31500, 'staff_paid' => 28000],
                'shifts' => [
                    ['staff' => 'Mery', 'place' => 'Thodupuzha', 'phone' => '9539726208', 'in' => '2026-09-27 17:00:00', 'out' => '2026-10-25 17:00:00', 'days_str' => '28 days', 'days' => 28, 'salary' => 28000, 'adv' => 12000],
                ],
            ],
            // October 2026
            [
                'code' => 'KC-2026-10-01',
                'patient' => ['name' => 'Josap', 'gender' => 'male', 'age' => 78, 'category' => 'elderly_care'],
                'contact' => ['name' => 'Shibu', 'rel' => 'son', 'phone' => '6282962975'],
                'service_type' => 'home_care',
                'location' => 'Home - Pookattupady',
                'hospital_id' => $hospitalsMap['Home Care - Pookattupady'] ?? null,
                'ward' => 'Elderly Bed Support',
                'care_of' => null,
                'duty_start' => '2026-10-01',
                'duty_end' => '2026-10-28',
                'status' => 'completed',
                'billing' => ['package' => 26000, 'office' => 2000, 'salary' => 24000, 'cust_paid' => 26000, 'staff_paid' => 24000],
                'shifts' => [
                    ['staff' => 'Somi', 'place' => 'Alappuzha', 'phone' => '8921394515', 'in' => '2026-10-01 08:00:00', 'out' => '2026-10-28 08:00:00', 'days_str' => '28 days', 'days' => 28, 'salary' => 24000, 'adv' => 10000],
                ],
            ],
            [
                'code' => 'KC-2026-10-02',
                'patient' => ['name' => 'Siseli', 'gender' => 'female', 'age' => 76, 'category' => 'general_care'],
                'contact' => ['name' => 'Senny', 'rel' => 'son', 'phone' => '7034937529'],
                'service_type' => 'hospital_duty',
                'location' => 'MOSC Medical College Hospital',
                'hospital_id' => $hospitalsMap['MOSC Medical College Hospital'] ?? null,
                'ward' => 'Kolenchery Ward',
                'care_of' => null,
                'duty_start' => '2026-10-01',
                'duty_end' => '2026-10-03',
                'status' => 'completed',
                'billing' => ['package' => 4000, 'office' => 1500, 'salary' => 2500, 'cust_paid' => 4000, 'staff_paid' => 2500],
                'shifts' => [
                    ['staff' => 'Usha', 'place' => 'Idukki', 'phone' => '7510779968', 'in' => '2026-10-01 13:00:00', 'out' => '2026-10-03 15:30:00', 'days_str' => '2 days', 'days' => 2, 'salary' => 2500, 'adv' => 1000],
                ],
            ],
            [
                'code' => 'KC-2026-10-03',
                'patient' => ['name' => 'Sarasothy', 'gender' => 'female', 'age' => 58, 'category' => 'post_surgery'],
                'contact' => ['name' => 'Vishu', 'rel' => 'bystander', 'phone' => '9847209592', 'alt' => '9846372960'],
                'service_type' => 'hospital_duty',
                'location' => 'GMC Kalamassery',
                'hospital_id' => $hospitalsMap['Government Medical College (GMC)'] ?? null,
                'ward' => 'Surgery Ward',
                'care_of' => 'sreeja',
                'duty_start' => '2026-10-02',
                'duty_end' => '2026-10-06',
                'status' => 'completed',
                'billing' => ['package' => 7000, 'office' => 1500, 'salary' => 5500, 'cust_paid' => 7000, 'staff_paid' => 5500],
                'shifts' => [
                    ['staff' => 'Nasila', 'place' => 'Alappuzha', 'phone' => '7356798520', 'in' => '2026-10-02 13:00:00', 'out' => '2026-10-06 14:00:00', 'days_str' => '4 days', 'days' => 4, 'salary' => 5500, 'adv' => 1500],
                ],
            ],
            [
                'code' => 'KC-2026-10-04',
                'patient' => ['name' => 'Shifana', 'gender' => 'female', 'age' => 20, 'category' => 'delivery_maternity'],
                'contact' => ['name' => 'Anson', 'rel' => 'husband', 'phone' => '7907650753'],
                'service_type' => 'hospital_duty',
                'location' => 'GMC Kalamassery',
                'hospital_id' => $hospitalsMap['Government Medical College (GMC)'] ?? null,
                'ward' => 'Delivery Ward',
                'care_of' => 'sreeja',
                'duty_start' => '2026-10-22',
                'duty_end' => '2026-10-28',
                'status' => 'completed',
                'billing' => ['package' => 8000, 'office' => 2000, 'salary' => 6000, 'cust_paid' => 8000, 'staff_paid' => 6000],
                'shifts' => [
                    ['staff' => 'Mumthaz', 'place' => 'Ernakulam', 'phone' => '8714227282', 'in' => '2026-10-23 17:00:00', 'out' => '2026-10-28 17:00:00', 'days_str' => '5 days', 'days' => 5, 'salary' => 6000, 'adv' => 500],
                ],
            ],
            // November 2026
            [
                'code' => 'KC-2026-11-01',
                'patient' => ['name' => 'Pol Devid', 'gender' => 'male', 'age' => 74, 'category' => 'elderly_care'],
                'contact' => ['name' => 'Messi', 'rel' => 'son', 'phone' => '8281978217', 'alt' => '9447920339'],
                'service_type' => 'hospital_duty',
                'location' => 'GMC Kalamassery',
                'hospital_id' => $hospitalsMap['Government Medical College (GMC)'] ?? null,
                'ward' => 'B Ward',
                'care_of' => null,
                'duty_start' => '2026-11-01',
                'duty_end' => '2026-11-25',
                'status' => 'completed',
                'billing' => ['package' => 21500, 'office' => 1500, 'salary' => 19100, 'cust_paid' => 20000, 'staff_paid' => 19100],
                'shifts' => [
                    ['staff' => 'Unni Krishna', 'place' => 'Thrissur', 'phone' => '9567641397', 'in' => '2026-11-01 15:00:00', 'out' => '2026-11-13 12:00:00', 'days_str' => '11 1/5 days', 'days' => 11.2, 'salary' => 15600, 'adv' => 5300],
                    ['staff' => 'Babu', 'place' => 'Idukki', 'phone' => '8848335657', 'in' => '2026-11-13 12:00:00', 'out' => '2026-11-23 12:00:00', 'days_str' => '10 days', 'days' => 10, 'salary' => 10000, 'adv' => 1500],
                    ['staff' => 'Subash Sabu', 'place' => 'Palakkad', 'phone' => '9946022966', 'in' => '2026-11-23 11:00:00', 'out' => '2026-11-25 11:00:00', 'days_str' => '2 days', 'days' => 2, 'salary' => 2000, 'adv' => 0],
                ],
            ],
            [
                'code' => 'KC-2026-11-02',
                'patient' => ['name' => 'Athulya', 'gender' => 'female', 'age' => 21, 'category' => 'general_care'],
                'contact' => ['name' => 'Minitha', 'rel' => 'mother', 'phone' => '9895680717'],
                'service_type' => 'home_care',
                'location' => 'Home - Kalamassery',
                'ward' => 'Home Care',
                'care_of' => null,
                'duty_start' => '2026-11-03',
                'duty_end' => '2026-11-13',
                'status' => 'completed',
                'billing' => ['package' => 11500, 'office' => 2500, 'salary' => 9000, 'cust_paid' => 10000, 'staff_paid' => 9000],
                'shifts' => [
                    ['staff' => 'Lincy', 'place' => 'Kozhikode', 'phone' => '6282303189', 'in' => '2026-11-03 07:00:00', 'out' => '2026-11-13 16:00:00', 'days_str' => '11 days', 'days' => 11, 'salary' => 9000, 'adv' => 5000],
                ],
            ],
            [
                'code' => 'KC-2026-11-03',
                'patient' => ['name' => 'Krishan Kutty', 'gender' => 'male', 'age' => 75, 'category' => 'elderly_care'],
                'contact' => ['name' => 'Danash', 'rel' => 'son', 'phone' => '8590370907', 'alt' => '8129968620'],
                'service_type' => 'hospital_duty',
                'location' => 'GMC Kalamassery',
                'hospital_id' => $hospitalsMap['Government Medical College (GMC)'] ?? null,
                'ward' => 'D Ward',
                'care_of' => null,
                'duty_start' => '2026-11-08',
                'duty_end' => '2026-11-21',
                'status' => 'completed',
                'billing' => ['package' => 18900, 'office' => 2000, 'salary' => 16900, 'cust_paid' => 18900, 'staff_paid' => 16900],
                'shifts' => [
                    ['staff' => 'Santosh', 'place' => 'Malappuram', 'phone' => '8086157900', 'in' => '2026-11-08 10:30:00', 'out' => '2026-11-21 10:30:00', 'days_str' => '13 days', 'days' => 13, 'salary' => 16900, 'adv' => 10000],
                ],
            ],
            [
                'code' => 'KC-2026-11-04',
                'patient' => ['name' => 'Hanna Maria', 'gender' => 'female', 'age' => 20, 'category' => 'delivery_maternity'],
                'contact' => ['name' => 'God Win', 'rel' => 'husband', 'phone' => '8589063464', 'alt' => '7593967462'],
                'service_type' => 'hospital_duty',
                'location' => 'GMC Kalamassery',
                'hospital_id' => $hospitalsMap['Government Medical College (GMC)'] ?? null,
                'ward' => 'Delivery Ward',
                'care_of' => 'security',
                'duty_start' => '2026-11-10',
                'duty_end' => '2026-11-14',
                'status' => 'completed',
                'billing' => ['package' => 6000, 'office' => 2000, 'salary' => 4000, 'cust_paid' => 6000, 'staff_paid' => 4000],
                'shifts' => [
                    ['staff' => 'Sindhu', 'place' => 'Alappuzha', 'phone' => '9946577712', 'in' => '2026-11-10 19:30:00', 'out' => '2026-11-14 19:30:00', 'days_str' => '4 days', 'days' => 4, 'salary' => 4000, 'adv' => 1000],
                ],
            ],
            [
                'code' => 'KC-2026-11-05',
                'patient' => ['name' => 'Thambi', 'gender' => 'male', 'age' => 57, 'category' => 'bed_ridden'],
                'contact' => ['name' => 'Moly Paul', 'rel' => 'wife', 'phone' => '9496640416', 'alt' => '9449345509'],
                'service_type' => 'hospital_duty',
                'location' => 'GMC Kalamassery',
                'hospital_id' => $hospitalsMap['Government Medical College (GMC)'] ?? null,
                'ward' => 'Tube Feed Bed-ridden',
                'care_of' => null,
                'duty_start' => '2026-11-18',
                'duty_end' => '2026-11-23',
                'status' => 'active',
                'billing' => ['package' => 6500, 'office' => 2000, 'salary' => 4200, 'cust_paid' => 4300, 'staff_paid' => 2300],
                'shifts' => [
                    ['staff' => 'Vinsent', 'place' => 'Varappuzha', 'phone' => '9207425353', 'in' => '2026-11-18 17:00:00', 'out' => '2026-11-23 17:00:00', 'days_str' => '5 days', 'days' => 5, 'salary' => 4200, 'adv' => 2300],
                ],
            ],
            [
                'code' => 'KC-2026-11-06',
                'patient' => ['name' => 'Usha', 'gender' => 'female', 'age' => 58, 'category' => 'post_surgery'],
                'contact' => ['name' => 'Rajith', 'rel' => 'son', 'phone' => '7025209522'],
                'service_type' => 'hospital_duty',
                'location' => 'GMC Kalamassery',
                'hospital_id' => $hospitalsMap['Government Medical College (GMC)'] ?? null,
                'ward' => 'Surgery Ward',
                'care_of' => null,
                'duty_start' => '2026-11-25',
                'duty_end' => '2026-11-27',
                'status' => 'active',
                'billing' => ['package' => 4000, 'office' => 1400, 'salary' => 2600, 'cust_paid' => 4000, 'staff_paid' => 2600],
                'shifts' => [
                    ['staff' => 'Lincy', 'place' => 'Kozhikode', 'phone' => '6282303189', 'in' => '2026-11-25 16:30:00', 'out' => '2026-11-27 16:30:00', 'days_str' => '2 days', 'days' => 2, 'salary' => 2600, 'adv' => 1000],
                ],
            ],
        ];

        foreach ($cases as $c) {
            // Patient
            $patient = Patient::create([
                'name' => $c['patient']['name'],
                'gender' => $c['patient']['gender'] ?? 'unknown',
                'age' => $c['patient']['age'] ?? null,
                'category' => $c['patient']['category'] ?? 'general_care',
                'city_area' => $c['location'],
            ]);

            // Bystander contact
            PatientContact::create([
                'patient_id' => $patient->id,
                'name' => $c['contact']['name'],
                'relationship' => $c['contact']['rel'] ?? 'bystander',
                'phone' => preg_replace('/[^0-9]/', '', $c['contact']['phone']),
                'alternate_phone' => isset($c['contact']['alt']) ? preg_replace('/[^0-9]/', '', $c['contact']['alt']) : null,
                'is_primary' => true,
            ]);

            // Booking
            $booking = ServiceBooking::create([
                'booking_code' => $c['code'],
                'patient_id' => $patient->id,
                'service_type' => $c['service_type'],
                'hospital_id' => $c['hospital_id'] ?? null,
                'location_name' => $c['location'],
                'ward' => $c['ward'],
                'care_of' => $c['care_of'] ?? null,
                'duty_start_date' => $c['duty_start'],
                'duty_end_date' => $c['duty_end'],
                'package_duration_days' => 28,
                'status' => $c['status'],
                'remarks' => 'Normal duty record',
            ]);

            // Billing Account
            $billing = BillingAccount::create([
                'service_booking_id' => $booking->id,
                'total_customer_charge' => $c['billing']['package'],
                'office_charge' => $c['billing']['office'],
                'total_staff_salary' => $c['billing']['salary'],
                'customer_paid_total' => $c['billing']['cust_paid'],
                'staff_paid_total' => $c['billing']['staff_paid'],
                'billing_status' => ($c['billing']['cust_paid'] >= $c['billing']['package'] && $c['billing']['staff_paid'] >= $c['billing']['salary']) ? 'fully_settled' : 'partially_settled',
            ]);

            // Ledger Entry: Office Commission Revenue
            AccountingLedgerEntry::create([
                'billing_account_id' => $billing->id,
                'service_booking_id' => $booking->id,
                'entry_type' => 'OFFICE_COMMISSION',
                'flow_type' => 'CREDIT',
                'amount' => $c['billing']['office'],
                'payment_method' => 'CASH',
                'transaction_date' => $c['duty_start'],
                'reference_note' => 'Agency service fee booked',
            ]);

            // Ledger Entry: Customer Advance Received
            if ($c['billing']['cust_paid'] > 0) {
                AccountingLedgerEntry::create([
                    'billing_account_id' => $billing->id,
                    'service_booking_id' => $booking->id,
                    'entry_type' => 'CUSTOMER_ADVANCE',
                    'flow_type' => 'CREDIT',
                    'amount' => $c['billing']['cust_paid'],
                    'payment_method' => 'CASH',
                    'transaction_date' => $c['duty_start'],
                    'reference_note' => 'Customer payment received',
                ]);
            }

            // Shifts
            foreach ($c['shifts'] as $s) {
                $staff = $getStaff($s['staff'], $s['place'] ?? null, $s['phone'] ?? null);

                $shift = DutyShift::create([
                    'service_booking_id' => $booking->id,
                    'staff_id' => $staff->id,
                    'duty_in_at' => Carbon::parse($s['in']),
                    'duty_out_at' => isset($s['out']) ? Carbon::parse($s['out']) : null,
                    'duty_days_display' => $s['days_str'],
                    'duty_days_count' => $s['days'],
                    'duty_context' => $c['service_type'] === 'home_care' ? 'home' : 'hospital',
                    'shift_status' => $c['status'] === 'completed' ? 'completed' : 'active',
                    'shift_salary' => $s['salary'],
                    'handover_notes' => 'Duty completed smoothly',
                ]);

                // Staff Advance Ledger Entry
                if (isset($s['adv']) && $s['adv'] > 0) {
                    AccountingLedgerEntry::create([
                        'billing_account_id' => $billing->id,
                        'service_booking_id' => $booking->id,
                        'duty_shift_id' => $shift->id,
                        'staff_id' => $staff->id,
                        'entry_type' => 'STAFF_ADVANCE',
                        'flow_type' => 'DEBIT',
                        'amount' => $s['adv'],
                        'payment_method' => 'CASH',
                        'transaction_date' => Carbon::parse($s['in'])->toDateString(),
                        'reference_note' => 'Advance cash given to nurse '.$staff->name,
                    ]);
                }

                // Staff Final Settlement Ledger Entry
                $settle = $s['salary'] - ($s['adv'] ?? 0);
                if ($settle > 0 && $c['status'] === 'completed') {
                    AccountingLedgerEntry::create([
                        'billing_account_id' => $billing->id,
                        'service_booking_id' => $booking->id,
                        'duty_shift_id' => $shift->id,
                        'staff_id' => $staff->id,
                        'entry_type' => 'STAFF_SALARY_PAYOUT',
                        'flow_type' => 'DEBIT',
                        'amount' => $settle,
                        'payment_method' => 'CASH',
                        'transaction_date' => Carbon::parse($s['out'] ?? $s['in'])->toDateString(),
                        'reference_note' => 'Salary closed / settlement to '.$staff->name,
                    ]);
                }
            }
        }

        // 4. Sample Website Service Inquiries
        ServiceInquiry::create([
            'name' => 'Ramesh Varma',
            'phone' => '9847112233',
            'service_needed' => 'hospital_bystander',
            'patient_gender' => 'male',
            'patient_age' => 70,
            'location' => 'GMC Kalamassery Medical College, ICU Ward',
            'preferred_start_date' => now()->addDay()->toDateString(),
            'message' => 'Need 24-hour experienced male bystander for elderly patient in ICU.',
            'status' => 'new',
        ]);

        ServiceInquiry::create([
            'name' => 'Dr. Deepa Nair',
            'phone' => '9447334455',
            'service_needed' => 'postnatal_care',
            'patient_gender' => 'female',
            'patient_age' => 28,
            'location' => 'Kakkanad, Ernakulam',
            'preferred_start_date' => now()->addDays(3)->toDateString(),
            'message' => 'Looking for trained delivery & baby care nurse for 28 days package.',
            'status' => 'new',
        ]);

        ServiceInquiry::create([
            'name' => 'Mathew Joseph',
            'phone' => '9744889900',
            'service_needed' => 'ambulance',
            'patient_gender' => 'female',
            'patient_age' => 82,
            'location' => 'From Aluva to Amrita Hospital',
            'preferred_start_date' => now()->toDateString(),
            'message' => 'Emergency ambulance transport with oxygen support required.',
            'status' => 'contacted',
        ]);
    }
}
