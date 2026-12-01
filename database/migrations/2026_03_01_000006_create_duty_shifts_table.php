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
        Schema::create('duty_shifts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_booking_id')->constrained()->cascadeOnDelete();
            $table->foreignId('staff_id')->constrained()->cascadeOnDelete();
            $table->dateTime('duty_in_at');
            $table->dateTime('duty_out_at')->nullable();
            $table->string('duty_days_display')->nullable(); // e.g. "8 1/5 days", "14 days", "28 days"
            $table->decimal('duty_days_count', 8, 2)->default(1.00); // 8.20, 14.00, etc.
            $table->string('duty_context')->default('hospital'); // hospital, home
            $table->string('shift_status')->default('completed'); // active, handed_over, completed, cancelled
            $table->decimal('shift_salary', 10, 2)->default(0.00); // salary allocated for this specific nurse shift
            $table->text('handover_notes')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('duty_shifts');
    }
};
