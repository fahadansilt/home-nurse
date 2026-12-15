<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\InteractsWithPrintViews;
use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class AuditLogController extends Controller
{
    use InteractsWithPrintViews;

    /**
     * Display the admin activity audit trail with module, month, and search filters.
     */
    public function index(Request $request): Response
    {
        $filters = [
            'month' => (string) $request->query('month', 'all'),
            'module' => (string) $request->query('module', 'all'),
            'search' => (string) $request->query('search', ''),
        ];

        $query = AuditLog::query();

        if (preg_match('/^\d{4}-\d{2}$/', $filters['month']) === 1) {
            $monthStart = Carbon::createFromFormat('Y-m-d', $filters['month'].'-01');
            if ($monthStart !== false) {
                $query->whereDate('created_at', '>=', $monthStart->copy()->startOfMonth()->toDateString())
                    ->whereDate('created_at', '<=', $monthStart->copy()->endOfMonth()->toDateString());
            }
        }

        if ($filters['module'] !== 'all') {
            $query->where('module', $filters['module']);
        }

        if ($filters['search'] !== '') {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('description', 'like', "%{$search}%")
                    ->orWhere('subject_label', 'like', "%{$search}%")
                    ->orWhere('user_name', 'like', "%{$search}%")
                    ->orWhere('action', 'like', "%{$search}%")
                    ->orWhere('ip_address', 'like', "%{$search}%");
            });
        }

        $logs = (clone $query)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(25)
            ->withQueryString();

        return Inertia::render('Admin/AuditLogs/Index', [
            'logs' => $logs,
            'monthOptions' => $this->buildMonthOptions($this->availableAuditMonths(), $filters['month']),
            'filters' => $filters,
            'summary' => [
                'total_events' => (clone $query)->count(),
                'today_events' => AuditLog::whereDate('created_at', now()->toDateString())->count(),
                'booking_shift_events' => (clone $query)->whereIn('module', ['booking', 'shift'])->count(),
                'payment_events' => (clone $query)->where('module', 'payment')->count(),
            ],
        ]);
    }

    /**
     * Fetch distinct YYYY-MM month keys present in audit logs.
     *
     * @return Collection<int, string>
     */
    private function availableAuditMonths(): Collection
    {
        return AuditLog::query()
            ->selectRaw('DISTINCT substr(created_at, 1, 7) as month_key')
            ->orderByDesc('month_key')
            ->pluck('month_key')
            ->filter()
            ->values();
    }
}
