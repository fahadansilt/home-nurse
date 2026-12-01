<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AccountingLedgerEntry;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AccountingController extends Controller
{
    /**
     * Display the financial accounting journal / cashbook.
     */
    public function index(Request $request): Response
    {
        $flow = $request->query('flow', 'all');
        $method = $request->query('method', 'all');
        $search = $request->query('search', '');

        $entries = $this->filteredEntriesQuery($flow, $method, $search)
            ->orderByDesc('transaction_date')
            ->orderByDesc('id')
            ->paginate(25)
            ->withQueryString();

        $totalCredit = (float) AccountingLedgerEntry::where('flow_type', 'CREDIT')->sum('amount');
        $totalDebit = (float) AccountingLedgerEntry::where('flow_type', 'DEBIT')->sum('amount');
        $totalCommission = (float) AccountingLedgerEntry::where('entry_type', 'OFFICE_COMMISSION')->sum('amount');

        return Inertia::render('Admin/Accounting/Index', [
            'entries' => $entries,
            'filters' => [
                'flow' => $flow,
                'method' => $method,
                'search' => $search,
            ],
            'summary' => [
                'total_inflow_credit' => $totalCredit,
                'total_outflow_debit' => $totalDebit,
                'net_cash_balance' => $totalCredit - $totalDebit,
                'total_commission' => $totalCommission,
            ],
        ]);
    }

    /**
     * Export filtered accounting journal to CSV.
     */
    public function exportCsv(Request $request): StreamedResponse
    {
        $flow = $request->query('flow', 'all');
        $method = $request->query('method', 'all');
        $search = $request->query('search', '');

        $entries = $this->filteredEntriesQuery($flow, $method, $search)
            ->orderByDesc('transaction_date')
            ->get();

        $filename = 'karuthal-care-cashbook-'.now()->format('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($entries) {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['Date', 'Booking Code', 'Entry Type', 'Flow', 'Party', 'Method', 'Amount', 'Reference Note']);

            foreach ($entries as $entry) {
                $isCustomerEntry = in_array($entry->entry_type, ['CUSTOMER_ADVANCE', 'CUSTOMER_PAYMENT', 'OFFICE_COMMISSION']);
                $party = (! $isCustomerEntry && $entry->staff?->name)
                    ? $entry->staff->name.' (Nurse)'
                    : ($entry->booking?->patient?->name ? $entry->booking->patient->name.' (Patient)' : '');

                fputcsv($handle, [
                    $entry->transaction_date?->format('Y-m-d'),
                    $entry->booking?->booking_code ?? '',
                    $entry->entry_type,
                    $entry->flow_type,
                    $party,
                    $entry->payment_method,
                    $entry->amount,
                    $entry->reference_note ?? '',
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    private function filteredEntriesQuery(string $flow, string $method, string $search)
    {
        $query = AccountingLedgerEntry::with([
            'booking.patient',
            'staff',
            'shift',
            'billingAccount',
        ]);

        if ($flow !== 'all') {
            $query->where('flow_type', $flow);
        }

        if ($method !== 'all') {
            $query->where('payment_method', $method);
        }

        if (! empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('reference_note', 'like', "%{$search}%")
                    ->orWhere('entry_type', 'like', "%{$search}%")
                    ->orWhereHas('booking', function ($bq) use ($search) {
                        $bq->where('booking_code', 'like', "%{$search}%")
                            ->orWhereHas('patient', function ($pq) use ($search) {
                                $pq->where('name', 'like', "%{$search}%");
                            });
                    })
                    ->orWhereHas('staff', function ($sq) use ($search) {
                        $sq->where('name', 'like', "%{$search}%");
                    });
            });
        }

        return $query;
    }
}
