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
        Schema::create('staff', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('gender')->nullable(); // male, female
            $table->string('phone');
            $table->string('alternate_phone')->nullable();
            $table->string('district')->nullable(); // EKM, Kollam, Idukki, Thrissur, Malappuram, Alappuzha, Palakkad, TVM, Kottayam, Kozhikode, Wayanad, Kasaragod
            $table->string('role_type')->default('staff_nurse'); // staff_nurse, hospital_bystander, home_nurse, general_attendant
            $table->boolean('is_active')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('staff');
    }
};
