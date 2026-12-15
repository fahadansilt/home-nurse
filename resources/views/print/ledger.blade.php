@extends('print.layout')

@section('page-title', 'Duty & Booking Ledger Print')
@section('back-label', 'Back to Ledger')
@section('doc-title', 'Duty & Booking Register')
@section('doc-meta', $filterMeta)
@section('doc-code', 'KC-DUTY-LEDGER')
@section('record-badge', count($rows).' '.(count($rows) === 1 ? 'Case' : 'Cases'))

@section('summary-strip')
    <section class="summary-grid" aria-label="Ledger Totals">
        <div class="summary-card">
            <span class="summary-label">Total Cases</span>
            <span class="summary-value">{{ $summary['total_bookings'] }}</span>
        </div>
        <div class="summary-card">
            <span class="summary-label">Office Charges</span>
            <span class="summary-value summary-value-emerald">{{ $summary['office_charge_total'] }}</span>
        </div>
        <div class="summary-card">
            <span class="summary-label">Customer Billed</span>
            <span class="summary-value">{{ $summary['customer_billing_total'] }}</span>
        </div>
        <div class="summary-card">
            <span class="summary-label">Customer Paid / Due</span>
            <span class="summary-value">{{ $summary['customer_paid_total'] }}</span>
            <span class="cell-sub text-due">Due: {{ $summary['customer_due_total'] }}</span>
        </div>
        <div class="summary-card">
            <span class="summary-label">Staff Salary</span>
            <span class="summary-value">{{ $summary['staff_salary_total'] }}</span>
        </div>
        <div class="summary-card">
            <span class="summary-label">Staff Paid / Due</span>
            <span class="summary-value">{{ $summary['staff_paid_total'] }}</span>
            <span class="cell-sub text-staff-due">Due: {{ $summary['staff_due_total'] }}</span>
        </div>
    </section>
@endsection

@section('register-table')
    <table class="register-table">
        <thead>
            <tr>
                <th class="center" style="width: 28px;">#</th>
                <th>Date / Code / Status</th>
                <th>Location &amp; Ward</th>
                <th>Patient &amp; Bystander</th>
                <th>Assigned Staff</th>
                <th>Duty In / Out</th>
                <th class="center">Days</th>
                <th class="num">Office Fee</th>
                <th class="num">Customer (Paid / Due)</th>
                <th class="num">Staff (Salary / Due)</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($rows as $index => $row)
                @php
                    $statusBadgeClass = match ($row['status']) {
                        'active' => 'badge-active',
                        'cancelled' => 'badge-cancelled',
                        default => 'badge-completed',
                    };
                @endphp
                <tr>
                    <td class="center">{{ $index + 1 }}</td>
                    <td class="nowrap">
                        <span class="cell-primary">{{ $row['start_date'] }}</span>
                        <span class="cell-sub mono">{{ $row['booking_code'] }}</span>
                        <span class="badge {{ $statusBadgeClass }}">{{ $row['status'] }}</span>
                        <span class="cell-sub">{{ $row['service_type_label'] }}</span>
                        @if (! empty($row['care_of']))
                            <span class="cell-sub">C/O: {{ $row['care_of'] }}</span>
                        @endif
                    </td>
                    <td>
                        <span class="cell-primary">{{ $row['location_name'] }}</span>
                        @if (! empty($row['ward']))
                            <span class="cell-sub">Ward: {{ $row['ward'] }}</span>
                        @endif
                    </td>
                    <td>
                        <span class="cell-primary">
                            {{ $row['patient_name'] }}
                            @if (! empty($row['patient_age']))
                                ({{ $row['patient_age'] }}y{{ ! empty($row['patient_gender']) ? ', '.strtoupper(substr($row['patient_gender'], 0, 1)) : '' }})
                            @elseif (! empty($row['patient_gender']))
                                ({{ strtoupper(substr($row['patient_gender'], 0, 1)) }})
                            @endif
                            @if (! empty($row['patient_weight']))
                                &bull; {{ rtrim(rtrim(number_format((float) $row['patient_weight'], 1, '.', ''), '0'), '.') }} kg
                            @endif
                        </span>
                        @if (! empty($row['contact_name']) || ! empty($row['contact_phone']))
                            <span class="cell-sub">
                                {{ $row['contact_name'] ?: 'Contact' }}
                                @if (! empty($row['contact_relationship']))
                                    ({{ $row['contact_relationship'] }})
                                @endif
                                @if (! empty($row['contact_phone']))
                                    &bull; {{ $row['contact_phone'] }}
                                @endif
                            </span>
                        @endif
                        @if (! empty($row['contact_alt_phone']))
                            <span class="cell-sub">Alt: {{ $row['contact_alt_phone'] }}</span>
                        @endif
                        @if (! empty($row['relative_name']) || ! empty($row['relative_phone']))
                            <span class="cell-sub">
                                Rel: {{ $row['relative_name'] ?: 'Relative' }}
                                @if (! empty($row['relative_phone']))
                                    &bull; {{ $row['relative_phone'] }}
                                @endif
                            </span>
                        @endif
                    </td>
                    <td>
                        @forelse ($row['shifts'] as $shiftIndex => $shift)
                            <div class="shift-stack-item">
                                <span class="cell-primary">
                                    @if (count($row['shifts']) > 1)
                                        #{{ $shiftIndex + 1 }}
                                    @endif
                                    {{ $shift['staff_name'] }}
                                </span>
                                @if (! empty($shift['staff_district']) || ! empty($shift['staff_phone']))
                                    <span class="cell-sub">
                                        {{ $shift['staff_district'] ?: 'Staff' }}
                                        @if (! empty($shift['staff_phone']))
                                            &bull; {{ $shift['staff_phone'] }}
                                        @endif
                                    </span>
                                @endif
                            </div>
                        @empty
                            <span class="cell-sub">Unassigned</span>
                        @endforelse
                    </td>
                    <td class="nowrap">
                        @forelse ($row['shifts'] as $shift)
                            <div class="shift-stack-item">
                                <span><strong>In:</strong> {{ $shift['duty_in'] }}</span>
                                <span class="cell-sub">
                                    <strong>Out:</strong>
                                    @if ($shift['is_ongoing'])
                                        <span class="text-settled">Ongoing</span>
                                    @else
                                        {{ $shift['duty_out'] }}
                                    @endif
                                </span>
                            </div>
                        @empty
                            <span>-</span>
                        @endforelse
                    </td>
                    <td class="center nowrap">
                        @forelse ($row['shifts'] as $shift)
                            <div class="shift-stack-item">
                                <span class="cell-primary">{{ $shift['days_display'] }}</span>
                            </div>
                        @empty
                            <span>-</span>
                        @endforelse
                    </td>
                    <td class="num">
                        <span class="cell-primary">{{ $row['office_fee'] }}</span>
                    </td>
                    <td class="num">
                        <span class="cell-primary">{{ $row['cust_paid'] }}</span>
                        <span class="cell-sub">Billed: {{ $row['cust_billed'] }}</span>
                        @if ($row['has_cust_due'])
                            <span class="cell-sub text-due">Due: {{ $row['cust_due'] }}</span>
                        @else
                            <span class="cell-sub text-settled">Settled</span>
                        @endif
                    </td>
                    <td class="num">
                        <span class="cell-primary">{{ $row['staff_salary'] }}</span>
                        <span class="cell-sub">Paid: {{ $row['staff_paid'] }}</span>
                        @if ($row['has_staff_due'])
                            <span class="cell-sub text-staff-due">Due: {{ $row['staff_due'] }}</span>
                        @else
                            <span class="cell-sub text-settled">Settled</span>
                        @endif
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="10" class="empty-state">
                        No duty records match the active filter criteria.
                    </td>
                </tr>
            @endforelse
        </tbody>
        @if (count($rows) > 0)
            <tfoot>
                <tr>
                    <td colspan="7">Totals ({{ $summary['total_bookings'] }} {{ $summary['total_bookings'] === 1 ? 'case' : 'cases' }})</td>
                    <td class="num">{{ $summary['office_charge_total'] }}</td>
                    <td class="num">
                        <div>Paid: {{ $summary['customer_paid_total'] }}</div>
                        <div class="cell-sub">Billed: {{ $summary['customer_billing_total'] }} &bull; Due: {{ $summary['customer_due_total'] }}</div>
                    </td>
                    <td class="num">
                        <div>Salary: {{ $summary['staff_salary_total'] }}</div>
                        <div class="cell-sub">Paid: {{ $summary['staff_paid_total'] }} &bull; Due: {{ $summary['staff_due_total'] }}</div>
                    </td>
                </tr>
            </tfoot>
        @endif
    </table>
@endsection
