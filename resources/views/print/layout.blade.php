<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('page-title', 'Print Register') - Karuthal Care</title>
    <style>
        @page {
            size: A4 landscape;
            margin: 10mm 11mm;
        }

        *,
        *::before,
        *::after {
            box-sizing: border-box;
        }

        html,
        body {
            margin: 0;
            padding: 0;
            background-color: #f1f5f9;
            color: #0f172a;
            font-family: "Inter", "Segoe UI", system-ui, -apple-system, Arial, sans-serif;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }

        /* Screen-only control bar */
        .print-toolbar {
            position: sticky;
            top: 0;
            z-index: 40;
            background-color: #0f172a;
            color: #ffffff;
            border-bottom: 1px solid #1e293b;
            padding: 10px 20px;
            box-shadow: 0 2px 10px rgba(15, 23, 42, 0.16);
        }

        .toolbar-inner {
            max-width: 1240px;
            margin: 0 auto;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
        }

        .toolbar-group {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 10px;
        }

        .toolbar-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
            min-height: 38px;
            padding: 8px 14px;
            border-radius: 8px;
            font-size: 13px;
            font-weight: 700;
            line-height: 1;
            text-decoration: none;
            cursor: pointer;
            border: 1px solid transparent;
            transition: background-color 0.15s ease, border-color 0.15s ease;
        }

        .toolbar-btn-back {
            background-color: #1e293b;
            color: #f8fafc;
            border-color: #334155;
        }

        .toolbar-btn-back:hover {
            background-color: #334155;
        }

        .toolbar-btn-print {
            background-color: #2563eb;
            color: #ffffff;
            border-color: #3b82f6;
        }

        .toolbar-btn-print:hover {
            background-color: #1d4ed8;
        }

        .toolbar-context {
            font-size: 12px;
            font-weight: 600;
            color: #cbd5e1;
        }

        .toolbar-pill {
            display: inline-flex;
            align-items: center;
            padding: 5px 10px;
            border-radius: 9999px;
            background-color: #1e293b;
            border: 1px solid #334155;
            color: #e2e8f0;
            font-size: 12px;
            font-weight: 600;
        }

        .toolbar-filter-form {
            display: inline-flex;
            align-items: center;
            gap: 8px;
        }

        .toolbar-filter-label {
            font-size: 12px;
            font-weight: 700;
            color: #cbd5e1;
        }

        .toolbar-select {
            min-height: 38px;
            padding: 6px 12px;
            border-radius: 8px;
            background-color: #1e293b;
            color: #f8fafc;
            border: 1px solid #475569;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
        }

        .toolbar-select:hover,
        .toolbar-select:focus {
            border-color: #60a5fa;
            outline: none;
        }

        /* Paper container */
        .paper-sheet {
            max-width: 1240px;
            margin: 18px auto 28px;
            background-color: #ffffff;
            border: 1px solid #cbd5e1;
            border-radius: 10px;
            box-shadow: 0 4px 20px rgba(15, 23, 42, 0.07);
            padding: 22px 24px;
        }

        /* Register Header */
        .doc-header {
            display: flex;
            flex-wrap: wrap;
            align-items: flex-end;
            justify-content: space-between;
            gap: 12px;
            padding-bottom: 12px;
            margin-bottom: 14px;
            border-bottom: 2px solid #0f172a;
        }

        .doc-eyebrow {
            font-size: 10px;
            font-weight: 800;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            color: #475569;
            margin: 0 0 3px;
        }

        .doc-title {
            font-size: 20px;
            font-weight: 800;
            color: #0f172a;
            margin: 0;
            line-height: 1.2;
        }

        .doc-meta {
            margin: 4px 0 0;
            font-size: 11px;
            font-weight: 600;
            color: #475569;
        }

        .doc-stamp {
            text-align: right;
            font-size: 10.5px;
            color: #475569;
            line-height: 1.45;
        }

        .doc-stamp strong {
            color: #0f172a;
        }

        /* Summary KPI row */
        .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));
            gap: 8px;
            margin-bottom: 14px;
        }

        .summary-card {
            background-color: #f8fafc;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 7px 10px;
            break-inside: avoid;
        }

        .summary-label {
            display: block;
            font-size: 9px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: #475569;
            margin-bottom: 2px;
        }

        .summary-value {
            display: block;
            font-size: 13.5px;
            font-weight: 800;
            color: #0f172a;
            font-variant-numeric: tabular-nums;
        }

        .summary-value-emerald {
            color: #047857;
        }

        .summary-value-amber {
            color: #b45309;
        }

        .summary-value-rose {
            color: #be123c;
        }

        /* Table wrapper for screen preview */
        .table-scroll {
            width: 100%;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
        }

        /* Clean register table */
        table.register-table {
            width: 100%;
            border-collapse: collapse;
            border: 1px solid #94a3b8;
            font-size: 10.5px;
            line-height: 1.38;
            color: #0f172a;
        }

        table.register-table thead {
            display: table-header-group;
        }

        table.register-table tfoot {
            display: table-row-group;
        }

        table.register-table tr {
            break-inside: avoid;
            page-break-inside: avoid;
        }

        table.register-table th {
            background-color: #f1f5f9;
            color: #0f172a;
            font-size: 9.5px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            text-align: left;
            padding: 7px 7px;
            border: 1px solid #94a3b8;
            vertical-align: middle;
            white-space: nowrap;
        }

        table.register-table td {
            padding: 6px 7px;
            border: 1px solid #cbd5e1;
            vertical-align: top;
        }

        table.register-table tbody tr:nth-child(even) {
            background-color: #f8fafc;
        }

        table.register-table tfoot tr {
            background-color: #e2e8f0;
            border-top: 2px solid #475569;
            font-weight: 800;
        }

        table.register-table tfoot td {
            padding: 7px;
            border: 1px solid #94a3b8;
            vertical-align: middle;
            font-size: 10.5px;
        }

        table.register-table .num,
        table.register-table th.num {
            text-align: right;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
        }

        table.register-table .center,
        table.register-table th.center {
            text-align: center;
        }

        table.register-table .nowrap {
            white-space: nowrap;
        }

        .cell-primary {
            font-weight: 700;
            color: #0f172a;
            display: block;
        }

        .cell-sub {
            font-size: 9.5px;
            color: #475569;
            display: block;
            margin-top: 2px;
        }

        .mono {
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }

        .badge {
            display: inline-block;
            padding: 1px 5px;
            border-radius: 4px;
            font-size: 8.5px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.03em;
            border: 1px solid #cbd5e1;
            background-color: #f8fafc;
            color: #334155;
            margin-top: 2px;
        }

        .badge-active,
        .badge-credit {
            background-color: #ecfdf5;
            border-color: #6ee7b7;
            color: #047857;
        }

        .badge-completed {
            background-color: #f1f5f9;
            border-color: #94a3b8;
            color: #334155;
        }

        .badge-cancelled,
        .badge-debit {
            background-color: #fff1f2;
            border-color: #fda4af;
            color: #be123c;
        }

        .text-due {
            color: #b45309;
            font-weight: 700;
        }

        .text-staff-due {
            color: #be123c;
            font-weight: 700;
        }

        .text-settled {
            color: #047857;
            font-weight: 700;
        }

        .shift-stack-item + .shift-stack-item {
            margin-top: 4px;
            padding-top: 4px;
            border-top: 1px dashed #cbd5e1;
        }

        .empty-state {
            text-align: center;
            padding: 28px 16px;
            color: #64748b;
            font-size: 12px;
        }

        .doc-footer {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            margin-top: 14px;
            padding-top: 10px;
            border-top: 1px solid #cbd5e1;
            font-size: 10px;
            color: #475569;
        }

        @media (max-width: 640px) {
            .print-toolbar {
                padding: 10px 12px;
            }

            .toolbar-context {
                display: none;
            }

            .paper-sheet {
                margin: 10px;
                padding: 14px 12px;
                border-radius: 8px;
            }

            .doc-title {
                font-size: 17px;
            }

            .doc-stamp {
                text-align: left;
            }

            .summary-grid {
                grid-template-columns: repeat(2, 1fr);
            }
        }

        @media print {
            html,
            body {
                background-color: #ffffff !important;
            }

            .no-print {
                display: none !important;
            }

            .paper-sheet {
                max-width: none !important;
                margin: 0 !important;
                padding: 0 !important;
                border: 0 !important;
                border-radius: 0 !important;
                box-shadow: none !important;
            }

            .table-scroll {
                overflow: visible !important;
            }

            table.register-table {
                font-size: 9.5px;
            }

            table.register-table th {
                font-size: 8.5px;
                padding: 5px 5px;
            }

            table.register-table td,
            table.register-table tfoot td {
                padding: 5px 5px;
            }
        }
    </style>
</head>
<body>
    <header class="print-toolbar no-print">
        <div class="toolbar-inner">
            <div class="toolbar-group">
                <a href="{{ $backUrl }}" class="toolbar-btn toolbar-btn-back">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="m15 18-6-6 6-6"/>
                    </svg>
                    <span>@yield('back-label', 'Back')</span>
                </a>
                <span class="toolbar-context">@yield('doc-title', 'Print Preview')</span>
            </div>

            <div class="toolbar-group">
                @isset($monthOptions, $printAction)
                    <form method="GET" action="{{ $printAction }}" class="toolbar-filter-form">
                        @foreach ($filters ?? [] as $filterKey => $filterValue)
                            @if ($filterKey !== 'month' && $filterValue !== '' && ($filterKey === 'search' || $filterValue !== 'all'))
                                <input type="hidden" name="{{ $filterKey }}" value="{{ $filterValue }}">
                            @endif
                        @endforeach
                        <label for="print-month-select" class="toolbar-filter-label">Month:</label>
                        <select id="print-month-select" name="month" onchange="this.form.submit()" class="toolbar-select">
                            <option value="all" @selected(($filters['month'] ?? 'all') === 'all')>All Months</option>
                            @foreach ($monthOptions as $monthOption)
                                <option value="{{ $monthOption['key'] }}" @selected(($filters['month'] ?? 'all') === $monthOption['key'])>
                                    {{ $monthOption['label'] }}
                                </option>
                            @endforeach
                        </select>
                    </form>
                @endisset

                @hasSection('record-badge')
                    <span class="toolbar-pill">@yield('record-badge')</span>
                @endif
                <button type="button" onclick="window.print()" class="toolbar-btn toolbar-btn-print">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <polyline points="6 9 6 2 18 2 18 9"/>
                        <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
                        <rect width="12" height="8" x="6" y="14"/>
                    </svg>
                    <span>Print / Save PDF</span>
                </button>
            </div>
        </div>
    </header>

    <main class="paper-sheet">
        <div class="doc-header">
            <div>
                <p class="doc-eyebrow">Karuthal Care Services &bull; Official Register</p>
                <h1 class="doc-title">@yield('doc-title')</h1>
                <p class="doc-meta">@yield('doc-meta')</p>
            </div>
            <div class="doc-stamp">
                <div><strong>Printed:</strong> {{ $generatedAt }}</div>
                <div>Document: @yield('doc-code', 'KC-REG')</div>
            </div>
        </div>

        @yield('summary-strip')

        <div class="table-scroll">
            @yield('register-table')
        </div>

        <footer class="doc-footer">
            <span>Karuthal Care &bull; 24/7 Hospital Bystander &amp; Home Nursing Management</span>
            <span>Verified By: _______________________________</span>
        </footer>
    </main>
</body>
</html>
