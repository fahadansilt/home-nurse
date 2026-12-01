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
        Schema::create('billing_accounts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_booking_id')->unique()->constrained()->cascadeOnDelete();
            $table->decimal('total_customer_charge', 10, 2)->default(0.00); // total client package cost
            $table->decimal('office_charge', 10, 2)->default(0.00); // agency service fee / commission
            $table->decimal('total_staff_salary', 10, 2)->default(0.00); // total salary payable for nurses
            $table->decimal('food_amount', 10, 2)->default(0.00); // food allowance
            $table->decimal('customer_paid_total', 10, 2)->default(0.00); // sum of client receipts
            $table->decimal('staff_paid_total', 10, 2)->default(0.00); // sum of payouts to nurses
            $table->string('billing_status')->default('pending'); // pending, partially_settled, fully_settled, cancelled
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('billing_accounts');
    }
};
