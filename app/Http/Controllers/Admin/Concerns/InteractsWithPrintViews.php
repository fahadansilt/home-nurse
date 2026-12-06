<?php

namespace App\Http\Controllers\Admin\Concerns;

use Carbon\Carbon;
use Carbon\CarbonInterface;

trait InteractsWithPrintViews
{
    /**
     * Format an amount with Indian Rupee comma grouping without relying on ext-intl.
     */
    protected function formatInr(float|int|string|null $amount): string
    {
        $value = round((float) ($amount ?? 0), 2);
        $prefix = $value < 0 ? '-₹' : '₹';
        $abs = abs($value);

        [$whole, $decimals] = explode('.', number_format($abs, 2, '.', ''));

        if (strlen($whole) > 3) {
            $lastThree = substr($whole, -3);
            $rest = preg_replace('/\B(?=(\d{2})+(?!\d))/', ',', substr($whole, 0, -3));
            $whole = $rest.','.$lastThree;
        }

        return $prefix.$whole.($decimals !== '00' ? '.'.$decimals : '');
    }

    /**
     * Format a model date or string cleanly for printed registers.
     */
    protected function formatPrintDate(mixed $date, string $fallback = '-'): string
    {
        if ($date instanceof CarbonInterface) {
            return $date->format('d M Y');
        }

        if (is_string($date) && $date !== '') {
            $timestamp = strtotime($date);

            return $timestamp !== false ? date('d M Y', $timestamp) : $fallback;
        }

        return $fallback;
    }

    /**
     * Build an admin return URL while preserving only active non-default filters.
     *
     * @param  array<string, string>  $filters
     */
    protected function buildBackUrl(string $routeName, array $filters): string
    {
        $activeQuery = [];

        foreach ($filters as $key => $value) {
            $isSearch = $key === 'search';

            if ($isSearch ? $value !== '' : ($value !== 'all' && $value !== '')) {
                $activeQuery[$key] = $value;
            }
        }

        return route($routeName, $activeQuery);
    }

    /**
     * Format a YYYY-MM filter key into a readable month label.
     */
    protected function formatMonthLabel(string $month): string
    {
        if (preg_match('/^\d{4}-\d{2}$/', $month) !== 1) {
            return 'All Months';
        }

        $parsed = Carbon::createFromFormat('Y-m-d', $month.'-01');

        return $parsed !== false ? $parsed->format('M Y') : 'All Months';
    }

    /**
     * Merge distinct database month keys (YYYY-MM) with rolling recent months into sorted options.
     *
     * @param  iterable<int, string|null>  $dbMonths
     * @return list<array{key: string, label: string}>
     */
    protected function buildMonthOptions(iterable $dbMonths, string $selectedMonth = 'all'): array
    {
        $keys = collect($dbMonths)
            ->filter(fn ($key) => is_string($key) && preg_match('/^\d{4}-\d{2}$/', $key) === 1)
            ->values();

        $currentMonth = now()->startOfMonth();
        for ($i = 0; $i < 10; $i++) {
            $keys->push($currentMonth->copy()->subMonths($i)->format('Y-m'));
        }

        if (preg_match('/^\d{4}-\d{2}$/', $selectedMonth) === 1) {
            $keys->push($selectedMonth);
        }

        return $keys->unique()
            ->sortDesc()
            ->values()
            ->map(fn (string $key): array => [
                'key' => $key,
                'label' => $this->formatMonthLabel($key),
            ])
            ->all();
    }
}
