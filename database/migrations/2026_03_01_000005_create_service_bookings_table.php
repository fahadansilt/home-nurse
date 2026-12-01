<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('service_bookings', function (Blueprint $table) {
            $table->id();
            $table->string('booking_code')->unique(); // e.g. KC-2026-001
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->string('service_type')->default('hospital_duty'); // hospital_duty, home_care, delivery_care, ambulance
            $table->foreignId('hospital_id')->nullable()->constrained()->nullOnDelete();
            $table->string('location_name'); // hospital name or home address
            $table->string('ward')->nullable(); // ICU, B Ward, E Ward, Delivery, Surgery, Bed-ridden, Supporting
            $table->string('care_of')->nullable(); // Referrer / Agent / Contact e.g. manu f ward, sanal, Babu, gogo
            $table->date('duty_start_date');
            $table->date('duty_end_date')->nullable();
            $table->integer('package_duration_days')->nullable(); // e.g. 28 days
            $table->string('status')->default('active'); // active, completed, cancelled
            $table->text('remarks')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('service_bookings');
    }
};
