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
        Schema::create('accounting_ledger_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('billing_account_id')->constrained()->cascadeOnDelete();
            $table->foreignId('service_booking_id')->constrained()->cascadeOnDelete();
            $table->foreignId('duty_shift_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('staff_id')->nullable()->constrained()->nullOnDelete();
            $table->string('entry_type'); // CUSTOMER_ADVANCE, CUSTOMER_PAYMENT, OFFICE_COMMISSION, STAFF_ADVANCE, STAFF_SALARY_PAYOUT, FOOD_ALLOWANCE
            $table->string('flow_type'); // CREDIT (Inflow to Agency), DEBIT (Outflow from Agency / Payout to Staff)
            $table->decimal('amount', 10, 2);
            $table->string('payment_method')->default('CASH'); // CASH, GPAY, BANK_TRANSFER, OTHER
            $table->date('transaction_date');
            $table->string('reference_note')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('accounting_ledger_entries');
    }
};
