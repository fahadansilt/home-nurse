<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Patient;
use App\Models\PatientContact;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PatientController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search', '');
        $category = $request->query('category', 'all');

        $query = Patient::with(['contacts', 'bookings.shifts.staff', 'bookings.billing']);

        if ($category !== 'all') {
            $query->where('category', $category);
        }

        if (! empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('city_area', 'like', "%{$search}%")
                    ->orWhereHas('contacts', function ($cq) use ($search) {
                        $cq->where('phone', 'like', "%{$search}%")
                            ->orWhere('name', 'like', "%{$search}%");
                    });
            });
        }

        $patients = $query->orderBy('name')->get();

        return Inertia::render('Admin/Patients/Index', [
            'patients' => $patients,
            'filters' => [
                'search' => $search,
                'category' => $category,
            ],
        ]);
    }

    public function update(Request $request, Patient $patient): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'gender' => ['required', 'string', 'in:male,female,other,unknown'],
            'age' => ['nullable', 'integer', 'min:0', 'max:130'],
            'category' => ['required', 'string', 'max:100'],
            'city_area' => ['nullable', 'string', 'max:255'],
            'medical_notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $patient->update($validated);

        return back()->with('success', "Patient record updated for {$patient->name}!");
    }

    public function addContact(Request $request, Patient $patient): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'relationship' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', 'max:20'],
            'alternate_phone' => ['nullable', 'string', 'max:20'],
            'is_primary' => ['nullable', 'boolean'],
        ]);

        if (! empty($validated['is_primary'])) {
            $patient->contacts()->update(['is_primary' => false]);
        }

        PatientContact::create([
            'patient_id' => $patient->id,
            'name' => $validated['name'],
            'relationship' => $validated['relationship'],
            'phone' => preg_replace('/[^0-9]/', '', $validated['phone']),
            'alternate_phone' => ! empty($validated['alternate_phone']) ? preg_replace('/[^0-9]/', '', $validated['alternate_phone']) : null,
            'is_primary' => (bool) ($validated['is_primary'] ?? false),
        ]);

        return back()->with('success', "Contact added for {$patient->name}!");
    }
}
