<?php

use App\Http\Controllers\Admin\AccountingController;
use App\Http\Controllers\Admin\AuditLogController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\GuideController;
use App\Http\Controllers\Admin\InquiryController;
use App\Http\Controllers\Admin\LedgerController;
use App\Http\Controllers\Admin\PatientController;
use App\Http\Controllers\Admin\StaffController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PublicController;
use Illuminate\Support\Facades\Route;

// Public Routes
Route::get('/', [PublicController::class, 'index'])->name('home');
Route::post('/inquiries', [PublicController::class, 'storeInquiry'])->name('inquiries.store');
Route::redirect('/admin/login', '/login');

// Admin Authenticated Routes
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/admin', [DashboardController::class, 'index'])->name('admin.dashboard');
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // Ledger & Duty Management
    Route::get('/admin/ledger', [LedgerController::class, 'index'])->name('admin.ledger.index');
    Route::get('/admin/ledger/print', [LedgerController::class, 'print'])->name('admin.ledger.print');
    Route::get('/admin/ledger/export', [LedgerController::class, 'exportCsv'])->name('admin.ledger.export');
    Route::post('/admin/ledger/bookings', [LedgerController::class, 'storeBooking'])->name('admin.ledger.store');
    Route::put('/admin/ledger/bookings/{booking}', [LedgerController::class, 'updateBooking'])->name('admin.ledger.update');
    Route::delete('/admin/ledger/bookings/{booking}', [LedgerController::class, 'destroyBooking'])->name('admin.ledger.destroy');
    Route::post('/admin/ledger/bookings/{booking}/shifts', [LedgerController::class, 'addShift'])->name('admin.ledger.shift.add');
    Route::put('/admin/ledger/shifts/{shift}', [LedgerController::class, 'updateShift'])->name('admin.ledger.shift.update');
    Route::post('/admin/ledger/bookings/{booking}/payments', [LedgerController::class, 'recordPayment'])->name('admin.ledger.payment.record');

    // Accounting Journal
    Route::get('/admin/accounting', [AccountingController::class, 'index'])->name('admin.accounting.index');
    Route::get('/admin/accounting/print', [AccountingController::class, 'print'])->name('admin.accounting.print');
    Route::get('/admin/accounting/export', [AccountingController::class, 'exportCsv'])->name('admin.accounting.export');

    // Staff Directory
    Route::get('/admin/staff', [StaffController::class, 'index'])->name('admin.staff.index');
    Route::post('/admin/staff', [StaffController::class, 'store'])->name('admin.staff.store');
    Route::put('/admin/staff/{staff}', [StaffController::class, 'update'])->name('admin.staff.update');

    // Patients Directory
    Route::get('/admin/patients', [PatientController::class, 'index'])->name('admin.patients.index');
    Route::put('/admin/patients/{patient}', [PatientController::class, 'update'])->name('admin.patients.update');
    Route::post('/admin/patients/{patient}/contacts', [PatientController::class, 'addContact'])->name('admin.patients.contacts.store');

    // Inquiries Pipeline
    Route::get('/admin/inquiries', [InquiryController::class, 'index'])->name('admin.inquiries.index');
    Route::patch('/admin/inquiries/{inquiry}/status', [InquiryController::class, 'updateStatus'])->name('admin.inquiries.status');
    Route::post('/admin/inquiries/{inquiry}/convert', [InquiryController::class, 'convertToBooking'])->name('admin.inquiries.convert');

    // Audit Logs
    Route::get('/admin/audit-logs', [AuditLogController::class, 'index'])->name('admin.audit-logs.index');

    // User Guide
    Route::get('/admin/guide', [GuideController::class, 'index'])->name('admin.guide.index');

    // Profile
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
