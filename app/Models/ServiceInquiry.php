<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ServiceInquiry extends Model
{
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'phone',
        'service_needed',
        'patient_gender',
        'patient_age',
        'location',
        'preferred_start_date',
        'message',
        'status',
    ];

    /**
     * @var array<string, string>
     */
    protected $casts = [
        'preferred_start_date' => 'date',
        'patient_age' => 'integer',
    ];
}
