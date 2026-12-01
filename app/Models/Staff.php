<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Staff extends Model
{
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'gender',
        'phone',
        'alternate_phone',
        'district',
        'role_type',
        'is_active',
        'notes',
    ];

    /**
     * @var array<string, string>
     */
    protected $casts = [
        'is_active' => 'boolean',
    ];

    /**
     * @return HasMany<DutyShift, $this>
     */
    public function shifts(): HasMany
    {
        return $this->hasMany(DutyShift::class);
    }

    /**
     * @return HasMany<AccountingLedgerEntry, $this>
     */
    public function ledgerEntries(): HasMany
    {
        return $this->hasMany(AccountingLedgerEntry::class);
    }
}
