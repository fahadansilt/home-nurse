<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DutyShift extends Model
{
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'service_booking_id',
        'staff_id',
        'duty_in_at',
        'duty_out_at',
        'duty_days_display',
        'duty_days_count',
        'duty_context',
        'shift_status',
        'shift_salary',
        'handover_notes',
    ];

    /**
     * @var array<string, string>
     */
    protected $casts = [
        'duty_in_at' => 'datetime',
        'duty_out_at' => 'datetime',
        'duty_days_count' => 'decimal:2',
        'shift_salary' => 'decimal:2',
    ];

    /**
     * @return BelongsTo<ServiceBooking, $this>
     */
    public function booking(): BelongsTo
    {
        return $this->belongsTo(ServiceBooking::class, 'service_booking_id');
    }

    /**
     * @return BelongsTo<Staff, $this>
     */
    public function staff(): BelongsTo
    {
        return $this->belongsTo(Staff::class);
    }

    /**
     * @return HasMany<AccountingLedgerEntry, $this>
     */
    public function ledgerEntries(): HasMany
    {
        return $this->hasMany(AccountingLedgerEntry::class);
    }
}
