<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ServiceBooking extends Model
{
    use HasFactory;

    /**
     * Generate a consistent monthly booking code like KC-2026-12-01.
     */
    public static function generateBookingCode(string $dutyStartDate): string
    {
        $yearMonth = Carbon::parse($dutyStartDate)->format('Y-m');
        $prefix = "KC-{$yearMonth}-";

        $lastCode = static::where('booking_code', 'like', "{$prefix}%")
            ->orderByDesc('booking_code')
            ->value('booking_code');

        $seq = 1;
        if ($lastCode && preg_match('/-(\d+)$/', $lastCode, $matches)) {
            $seq = ((int) $matches[1]) + 1;
        }

        $code = $prefix.str_pad((string) $seq, 2, '0', STR_PAD_LEFT);
        while (static::where('booking_code', $code)->exists()) {
            $seq++;
            $code = $prefix.str_pad((string) $seq, 2, '0', STR_PAD_LEFT);
        }

        return $code;
    }

    /**
     * @var list<string>
     */
    protected $fillable = [
        'booking_code',
        'patient_id',
        'service_type',
        'hospital_id',
        'location_name',
        'ward',
        'care_of',
        'duty_start_date',
        'duty_end_date',
        'package_duration_days',
        'status',
        'remarks',
    ];

    /**
     * @var array<string, string>
     */
    protected $casts = [
        'duty_start_date' => 'date',
        'duty_end_date' => 'date',
        'package_duration_days' => 'integer',
    ];

    /**
     * @return BelongsTo<Patient, $this>
     */
    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    /**
     * @return BelongsTo<Hospital, $this>
     */
    public function hospital(): BelongsTo
    {
        return $this->belongsTo(Hospital::class);
    }

    /**
     * @return HasMany<DutyShift, $this>
     */
    public function shifts(): HasMany
    {
        return $this->hasMany(DutyShift::class);
    }

    /**
     * @return HasOne<BillingAccount, $this>
     */
    public function billing(): HasOne
    {
        return $this->hasOne(BillingAccount::class);
    }

    /**
     * @return HasMany<AccountingLedgerEntry, $this>
     */
    public function ledgerEntries(): HasMany
    {
        return $this->hasMany(AccountingLedgerEntry::class);
    }
}
