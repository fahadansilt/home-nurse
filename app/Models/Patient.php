<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Patient extends Model
{
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'gender',
        'age',
        'weight',
        'category',
        'city_area',
        'medical_notes',
    ];

    /**
     * @return HasMany<PatientContact, $this>
     */
    public function contacts(): HasMany
    {
        return $this->hasMany(PatientContact::class);
    }

    /**
     * @return HasMany<ServiceBooking, $this>
     */
    public function bookings(): HasMany
    {
        return $this->hasMany(ServiceBooking::class);
    }
}
