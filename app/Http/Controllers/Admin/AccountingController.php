<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\InteractsWithPrintViews;
use App\Http\Controllers\Controller;
use App\Models\AccountingLedgerEntry;
use Carbon\Carbon;
use Illuminate\Contracts\View\View;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AccountingController extends Controller
{
    use InteractsWithPrintViews;

    /**
     * Display the financial accounting journal / cashbook.
     */
    public function index(Request $request): Response
    {
        $filters = $this->resolveAccountingFilters($request);
        $baseQuery = $this->filteredEntriesQuery(
            $filters['month'],
            $filters['flow'],
            $filters['method'],
            $filters['search']
        );

        $entries = (clone $baseQuery)
            ->orderByDesc('transaction_date')
            ->orderByDesc('id')
            ->paginate(25)
            ->withQueryString();

        $totalCredit = (float) (clone $baseQuery)->where('flow_type', 'CREDIT')->sum('amount');
        $totalDebit = (float) (clone $baseQuery)->where('flow_type', 'DEBIT')->sum('amount');
        $totalCommission = (float) (clone $baseQuery)->where('entry_type', 'OFFICE_COMMISSION')->sum('amount');

        return Inertia::render('Admin/Accounting/Index', [
            'entries' => $entries,
            'monthOptions' => $this->buildMonthOptions($this->availableEntryMonths(), $filters['month']),
            'filters' => $filters,
            'summary' => [
                'total_inflow_credit' => $totalCredit,
                'total_outflow_debit' => $totalDebit,
                'net_cash_balance' => $totalCredit - $totalDebit,
                'total_commission' => $totalCommission,
            ],
        ]);
    }

    /**
     * Render the clean HTML Blade print view for filtered accounting cashbook records.
     */
    public function print(Request $request): View
    {
        $filters = $this->resolveAccountingFilters($request);

        /** @var Collection<int, AccountingLedgerEntry> $entries */
        $entries = $this->filteredEntriesQuery(
            $filters['month'],
            $filters['flow'],
            $filters['method'],
            $filters['search']
        )
            ->orderByDesc('transaction_date')
            ->orderByDesc('id')
            ->get();

        $totalCredit = (float) $entries->where('flow_type', 'CREDIT')->sum('amount');
        $totalDebit = (float) $entries->where('flow_type', 'DEBIT')->sum('amount');
        $totalCommission = (float) $entries->where('entry_type', 'OFFICE_COMMISSION')->sum('amount');

        $rows = $entries->map(function (AccountingLedgerEntry $entry): array {
            $party = $this->resolvePartyLabel($entry);

            return [
                'date' => $this->formatPrintDate($entry->transaction_date),
                'booking_code' => $entry->booking?->booking_code ?? '-',
                'entry_type' => ucwords(strtolower(str_replace('_', ' ', (string) $entry->entry_type))),
                'party' => $party !== '' ? $party : '-',
                'method' => str_replace('_', ' ', (string) $entry->payment_method),
                'reference_note' => $entry->reference_note ?: '-',
                'is_credit' => $entry->flow_type === 'CREDIT',
                'amount' => $this->formatInr($entry->amount),
            ];
        })->values()->all();

        $filterParts = [
            'Period: '.$this->formatMonthLabel($filters['month']),
            'Flow: '.($filters['flow'] === 'all' ? 'All' : $filters['flow']),
            'Method: '.($filters['method'] === 'all' ? 'All' : str_replace('_', ' ', $filters['method'])),
        ];

        if ($filters['search'] !== '') {
            $filterParts[] = 'Search: "'.$filters['search'].'"';
        }

        return view('print.accounting', [
            'rows' => $rows,
            'filters' => $filters,
            'filterMeta' => implode(' • ', $filterParts),
            'monthOptions' => $this->buildMonthOptions($this->availableEntryMonths(), $filters['month']),
            'printAction' => route('admin.accounting.print'),
            'summary' => [
                'total_entries' => $entries->count(),
                'total_inflow_credit' => $this->formatInr($totalCredit),
                'total_outflow_debit' => $this->formatInr($totalDebit),
                'net_cash_balance' => $this->formatInr($totalCredit - $totalDebit),
                'total_commission' => $this->formatInr($totalCommission),
            ],
            'backUrl' => $this->buildBackUrl('admin.accounting.index', $filters),
            'generatedAt' => now()->format('d M Y, h:i A'),
        ]);
    }

    /**
     * Export filtered accounting journal to CSV.
     */
    public function exportCsv(Request $request): StreamedResponse
    {
        $filters = $this->resolveAccountingFilters($request);

        $entries = $this->filteredEntriesQuery(
            $filters['month'],
            $filters['flow'],
            $filters['method'],
            $filters['search']
        )
            ->orderByDesc('transaction_date')
            ->orderByDesc('id')
            ->get();

        $filename = 'karuthal-care-cashbook-'.now()->format('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($entries) {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['Date', 'Booking Code', 'Entry Type', 'Flow', 'Party', 'Method', 'Amount', 'Reference Note']);

            foreach ($entries as $entry) {
                $party = $this->resolvePartyLabel($entry);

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

    private function filteredEntriesQuery(string $month, string $flow, string $method, string $search)
    {
        $query = AccountingLedgerEntry::with([
            'booking.patient',
            'staff',
            'shift',
            'billingAccount',
        ]);

        if (preg_match('/^\d{4}-\d{2}$/', $month) === 1) {
            $monthStart = Carbon::createFromFormat('Y-m-d', $month.'-01');
            if ($monthStart !== false) {
                $query->whereDate('transaction_date', '>=', $monthStart->copy()->startOfMonth()->toDateString())
                    ->whereDate('transaction_date', '<=', $monthStart->copy()->endOfMonth()->toDateString());
            }
        }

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

    /**
     * Fetch distinct YYYY-MM month keys present in accounting entries.
     *
     * @return Collection<int, string>
     */
    private function availableEntryMonths(): Collection
    {
        return AccountingLedgerEntry::query()
            ->selectRaw('DISTINCT substr(transaction_date, 1, 7) as month_key')
            ->orderByDesc('month_key')
            ->pluck('month_key')
            ->filter()
            ->values();
    }

    /**
     * Extract normalized filter values from the incoming accounting request.
     *
     * @return array{month: string, flow: string, method: string, search: string}
     */
    private function resolveAccountingFilters(Request $request): array
    {
        return [
            'month' => (string) $request->query('month', 'all'),
            'flow' => (string) $request->query('flow', 'all'),
            'method' => (string) $request->query('method', 'all'),
            'search' => (string) $request->query('search', ''),
        ];
    }

    /**
     * Resolve the human-readable party name and role suffix for a journal entry.
     */
    private function resolvePartyLabel(AccountingLedgerEntry $entry): string
    {
        $isCustomerEntry = in_array($entry->entry_type, ['CUSTOMER_ADVANCE', 'CUSTOMER_PAYMENT', 'OFFICE_COMMISSION'], true);

        if (! $isCustomerEntry && $entry->staff?->name) {
            return $entry->staff->name.' (Nurse)';
        }

        if ($entry->booking?->patient?->name) {
            return $entry->booking->patient->name.' (Patient)';
        }

        return '';
    }
}
