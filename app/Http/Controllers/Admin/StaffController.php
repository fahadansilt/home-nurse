<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Staff;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StaffController extends Controller
{
    public function index(Request $request): Response
    {
        $district = $request->query('district', 'all');
        $status = $request->query('status', 'all');
        $search = $request->query('search', '');

        $query = Staff::withCount('shifts')
            ->withSum('shifts', 'shift_salary')
            ->with(['shifts' => function ($q) {
                $q->with('booking.patient')->latest('duty_in_at')->limit(5);
            }, 'ledgerEntries' => function ($q) {
                $q->where('flow_type', 'DEBIT');
            }]);

        if ($district !== 'all') {
            $query->where('district', $district);
        }

        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        }

        if (! empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('district', 'like', "%{$search}%");
            });
        }

        $staff = $query->orderByDesc('is_active')->orderBy('name')->get()->map(function ($s) {
            $s->total_paid = (float) $s->ledgerEntries->sum('amount');
            $s->total_earned = (float) ($s->shifts_sum_shift_salary ?? 0);

            return $s;
        });

        $districts = Staff::whereNotNull('district')
            ->distinct()
            ->pluck('district')
            ->sort()
            ->values();

        return Inertia::render('Admin/Staff/Index', [
            'staffList' => $staff,
            'districts' => $districts,
            'filters' => [
                'district' => $district,
                'status' => $status,
                'search' => $search,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'gender' => ['nullable', 'string', 'in:male,female,other'],
            'phone' => ['required', 'string', 'max:20'],
            'alternate_phone' => ['nullable', 'string', 'max:20'],
            'district' => ['required', 'string', 'max:100'],
            'role_type' => ['required', 'string', 'in:staff_nurse,hospital_bystander,home_nurse,general_attendant'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $staff = Staff::create([
            ...$validated,
            'phone' => preg_replace('/[^0-9]/', '', $validated['phone']),
            'alternate_phone' => ! empty($validated['alternate_phone']) ? preg_replace('/[^0-9]/', '', $validated['alternate_phone']) : null,
            'is_active' => true,
        ]);

        AuditLog::record(
            action: 'staff.created',
            module: 'staff',
            description: "Added staff member {$staff->name} ({$staff->district})",
            subject: $staff,
            subjectLabel: $staff->name,
            newValues: [
                'name' => $staff->name,
                'phone' => $staff->phone,
                'district' => $staff->district,
                'role_type' => $staff->role_type,
            ],
            request: $request,
        );

        return redirect()->route('admin.staff.index')->with('success', 'Staff nurse added to directory!');
    }

    public function update(Request $request, Staff $staff): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'gender' => ['nullable', 'string', 'in:male,female,other'],
            'phone' => ['required', 'string', 'max:20'],
            'alternate_phone' => ['nullable', 'string', 'max:20'],
            'district' => ['required', 'string', 'max:100'],
            'role_type' => ['required', 'string', 'in:staff_nurse,hospital_bystander,home_nurse,general_attendant'],
            'is_active' => ['required', 'boolean'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $beforeState = [
            'name' => $staff->name,
            'phone' => $staff->phone,
            'district' => $staff->district,
            'role_type' => $staff->role_type,
            'is_active' => $staff->is_active,
        ];

        $staff->update([
            ...$validated,
            'phone' => preg_replace('/[^0-9]/', '', $validated['phone']),
            'alternate_phone' => ! empty($validated['alternate_phone']) ? preg_replace('/[^0-9]/', '', $validated['alternate_phone']) : null,
        ]);

        $afterState = [
            'name' => $staff->name,
            'phone' => $staff->phone,
            'district' => $staff->district,
            'role_type' => $staff->role_type,
            'is_active' => $staff->is_active,
        ];
        $diff = AuditLog::diffAttributes($beforeState, $afterState);

        AuditLog::record(
            action: 'staff.updated',
            module: 'staff',
            description: "Updated staff profile for {$staff->name}",
            subject: $staff,
            subjectLabel: $staff->name,
            oldValues: $diff['old'],
            newValues: $diff['new'],
            request: $request,
        );

        return redirect()->route('admin.staff.index')->with('success', "Staff details updated for {$staff->name}!");
    }
}
