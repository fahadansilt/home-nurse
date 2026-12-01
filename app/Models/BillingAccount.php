<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BillingAccount extends Model
{
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'service_booking_id',
        'total_customer_charge',
        'office_charge',
        'total_staff_salary',
        'food_amount',
        'customer_paid_total',
        'staff_paid_total',
        'billing_status',
    ];

    /**
     * @var array<string, string>
     */
    protected $casts = [
        'total_customer_charge' => 'decimal:2',
        'office_charge' => 'decimal:2',
        'total_staff_salary' => 'decimal:2',
        'food_amount' => 'decimal:2',
        'customer_paid_total' => 'decimal:2',
        'staff_paid_total' => 'decimal:2',
    ];

    /**
     * @return BelongsTo<ServiceBooking, $this>
     */
    public function booking(): BelongsTo
    {
        return $this->belongsTo(ServiceBooking::class, 'service_booking_id');
    }

    /**
     * @return HasMany<AccountingLedgerEntry, $this>
     */
    public function ledgerEntries(): HasMany
    {
        return $this->hasMany(AccountingLedgerEntry::class);
    }

    /**
     * Customer outstanding balance due.
     */
    public function getCustomerBalanceDueAttribute(): float
    {
        return (float) ($this->total_customer_charge - $this->customer_paid_total);
    }

    /**
     * Staff outstanding salary balance due.
     */
    public function getStaffBalanceDueAttribute(): float
    {
        return (float) ($this->total_staff_salary - $this->staff_paid_total);
    }
}
