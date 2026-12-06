@extends('print.layout')

@section('page-title', 'Accounting Cashbook Print')
@section('back-label', 'Back to Cashbook')
@section('doc-title', 'Accounting Cashbook & Journal')
@section('doc-meta', $filterMeta)
@section('doc-code', 'KC-CASHBOOK')
@section('record-badge', count($rows).' '.(count($rows) === 1 ? 'Entry' : 'Entries'))

@section('summary-strip')
    <section class="summary-grid" aria-label="Cashbook Totals">
        <div class="summary-card">
            <span class="summary-label">Filtered Entries</span>
            <span class="summary-value">{{ $summary['total_entries'] }}</span>
        </div>
        <div class="summary-card">
            <span class="summary-label">Total Inflow (Cr)</span>
            <span class="summary-value summary-value-emerald">{{ $summary['total_inflow_credit'] }}</span>
        </div>
        <div class="summary-card">
            <span class="summary-label">Total Outflow (Dr)</span>
            <span class="summary-value summary-value-rose">{{ $summary['total_outflow_debit'] }}</span>
        </div>
        <div class="summary-card">
            <span class="summary-label">Net Balance</span>
            <span class="summary-value">{{ $summary['net_cash_balance'] }}</span>
        </div>
        <div class="summary-card">
            <span class="summary-label">Office Commission</span>
            <span class="summary-value summary-value-amber">{{ $summary['total_commission'] }}</span>
        </div>
    </section>
@endsection

@section('register-table')
    <table class="register-table">
        <thead>
            <tr>
                <th class="center" style="width: 28px;">#</th>
                <th>Date</th>
                <th>Booking Code</th>
                <th>Entry Type</th>
                <th>Party (Patient / Staff)</th>
                <th>Method</th>
                <th>Reference Note</th>
                <th class="num">Inflow (Cr)</th>
                <th class="num">Outflow (Dr)</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($rows as $index => $row)
                <tr>
                    <td class="center">{{ $index + 1 }}</td>
                    <td class="nowrap">{{ $row['date'] }}</td>
                    <td class="nowrap mono">{{ $row['booking_code'] }}</td>
                    <td>
                        <span class="badge {{ $row['is_credit'] ? 'badge-credit' : 'badge-debit' }}">
                            {{ $row['entry_type'] }}
                        </span>
                    </td>
                    <td>
                        <span class="cell-primary">{{ $row['party'] }}</span>
                    </td>
                    <td class="nowrap">{{ $row['method'] }}</td>
                    <td>{{ $row['reference_note'] }}</td>
                    <td class="num">
                        @if ($row['is_credit'])
                            <span class="text-settled">+{{ $row['amount'] }}</span>
                        @else
                            <span class="cell-sub">-</span>
                        @endif
                    </td>
                    <td class="num">
                        @if (! $row['is_credit'])
                            <span class="text-staff-due">-{{ $row['amount'] }}</span>
                        @else
                            <span class="cell-sub">-</span>
                        @endif
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="9" class="empty-state">
                        No accounting transactions match the active filter criteria.
                    </td>
                </tr>
            @endforelse
        </tbody>
        @if (count($rows) > 0)
            <tfoot>
                <tr>
                    <td colspan="7">Totals ({{ $summary['total_entries'] }} {{ $summary['total_entries'] === 1 ? 'entry' : 'entries' }} &bull; Net: {{ $summary['net_cash_balance'] }})</td>
                    <td class="num text-settled">{{ $summary['total_inflow_credit'] }}</td>
                    <td class="num text-staff-due">{{ $summary['total_outflow_debit'] }}</td>
                </tr>
            </tfoot>
        @endif
    </table>
@endsection
