<?php

namespace App\Http\Controllers;

use App\Models\Hospital;
use App\Models\ServiceInquiry;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PublicController extends Controller
{
    /**
     * Display public landing page.
     */
    public function index(): Response
    {
        $hospitals = Hospital::query()
            ->orderBy('type')
            ->orderBy('name')
            ->get();

        return Inertia::render('Public/Home', [
            'hospitals' => $hospitals,
            'contactPhone' => '9747406384',
            'contactLocation' => 'Near Kalamassery Medical College, Ernakulam, Kerala',
        ]);
    }

    /**
     * Store service inquiry from public visitor.
     */
    public function storeInquiry(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:20'],
            'service_needed' => ['required', 'string', 'max:100'],
            'patient_gender' => ['nullable', 'string', 'max:20'],
            'patient_age' => ['nullable', 'integer', 'min:0', 'max:130'],
            'location' => ['required', 'string', 'max:255'],
            'preferred_start_date' => ['nullable', 'date'],
            'message' => ['nullable', 'string', 'max:1000'],
        ]);

        ServiceInquiry::create([
            ...$validated,
            'status' => 'new',
        ]);

        return back()->with('success', 'Thank you! Your care request has been received. Our team will contact you immediately.');
    }
}
