import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import {
    ClipboardList,
    UserPlus,
    CreditCard,
    ReceiptText,
    Users,
    Inbox,
    CheckCircle2,
    Printer,
    ArrowRight,
    HeartHandshake,
    HelpCircle,
} from 'lucide-react';

export default function Guide() {
    const workflows = [
        {
            step: '1',
            title: 'How to Add a New Duty Booking',
            badge: 'Daily Task',
            icon: ClipboardList,
            color: 'bg-blue-50 text-blue-600',
            href: '/admin/ledger',
            linkText: 'Go to Duty Ledger',
            points: [
                'Open Duty & Booking Ledger from the left menu and click "+ New Duty Booking".',
                'Enter the Patient Name, Gender, Age, and Bystander Name & Mobile Number.',
                'Select Care Type (Hospital Duty, Home Care, Delivery Care, or Ambulance) and enter Hospital/Ward or Home Address.',
                'Pick the assigned Nurse/Attendant from the dropdown, enter Total Bill, Office Fee, Customer Advance, and Staff Salary.',
                'Click "Save & Record in Ledger" — this automatically updates Patients, Shifts, and Accounting Cashbook!',
            ],
        },
        {
            step: '2',
            title: 'How to Swap / Handover a Nurse (Shift Change)',
            badge: 'Handover',
            icon: UserPlus,
            color: 'bg-indigo-50 text-indigo-600',
            href: '/admin/ledger',
            linkText: 'Open Duty Ledger',
            points: [
                'Find the patient row in the Duty & Booking Ledger.',
                'Click the blue "Shift" button on the right side of that row.',
                'Select the new/replacement nurse, enter Duty In Date & Time, Days (e.g. 15 days), and their Shift Salary.',
                'Keep "Automatically mark previous active nurse shift as Handed Over" checked so the old nurse shift closes cleanly.',
                'Click the down arrow (⌄) on any row to inspect all past nurses and edit/close any shift out-time.',
            ],
        },
        {
            step: '3',
            title: 'How to Record Payments, Advances & Salary Closed',
            badge: 'Accounting',
            icon: CreditCard,
            color: 'bg-emerald-50 text-emerald-600',
            href: '/admin/ledger',
            linkText: 'Record Payment',
            points: [
                'Click the green "Pay" button on any patient row in the Duty Ledger.',
                'Use the quick "Fill Customer Due" or "Fill Staff Due" shortcut to auto-fill remaining balance.',
                'Choose Transaction Type: Customer Balance Payment (+), Staff Advance (-), or Staff Salary Settlement (-).',
                'Select Cash, Google Pay (GPay), or Bank Transfer and enter a note (e.g. GPay number or "Full settlement").',
                'Every payment immediately updates the row balance and appears in the Accounting Cashbook.',
            ],
        },
        {
            step: '4',
            title: 'How to Handle Website Inquiries (Leads)',
            badge: 'Leads',
            icon: Inbox,
            color: 'bg-rose-50 text-rose-600',
            href: '/admin/inquiries',
            linkText: 'View Website Leads',
            points: [
                'When a visitor fills out the form on your public website, a red badge appears on "Website Leads / Inquiries".',
                'Click Call or WhatsApp directly from the card to confirm patient & ward details.',
                'Click "Convert to Duty Booking" to turn that inquiry straight into an active ledger booking in 1 click!',
            ],
        },
        {
            step: '5',
            title: 'How to Manage Staff & Patients',
            badge: 'Directories',
            icon: Users,
            color: 'bg-purple-50 text-purple-600',
            href: '/admin/staff',
            linkText: 'Open Staff Directory',
            points: [
                'Staff Directory: Filter nurses by district (Ernakulam, Idukki, Thrissur, etc.), edit phone numbers, mark inactive, or view total earned & paid.',
                'Patients Directory: Search any patient by name or phone, update medical notes, or add extra family/bystander phone numbers.',
            ],
        },
        {
            step: '6',
            title: 'How to Print Register & Export Excel (CSV)',
            badge: 'Reports',
            icon: Printer,
            color: 'bg-amber-50 text-amber-600',
            href: '/admin/accounting',
            linkText: 'Open Cashbook',
            points: [
                'In Duty Ledger or Accounting Cashbook, filter by Month, Care Type, or Payment Method.',
                'Click "Export CSV" to download a spreadsheet you can open in Excel or Google Sheets.',
                'Click "Print" for a clean paper register layout without menus or buttons.',
            ],
        },
    ];

    return (
        <AdminLayout
            title="Simple User Guide"
            subtitle="Step-by-step manual to run daily Karuthal Care operations effortlessly"
        >
            <Head title="User Guide - Karuthal Care" />

            {/* QUICK INTRO CARD */}
            <Card className="mb-6 bg-gradient-to-r from-blue-50 via-white to-emerald-50 border-blue-200/80">
                <CardContent className="p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-blue-800 font-bold text-xs uppercase tracking-wider">
                            <HelpCircle className="w-4 h-4" /> Plain-Language Office Manual
                        </div>
                        <h2 className="text-xl font-extrabold text-slate-900">
                            Everything works like your physical register — only faster and automatic
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                            Whenever you record a booking, handover a nurse, or enter a Cash/GPay payment in the Duty Ledger,
                            all customer dues, nurse salaries, and monthly revenue totals update automatically.
                        </p>
                    </div>
                    <Link href="/admin/ledger" className="shrink-0">
                        <Button>
                            <ClipboardList className="w-4 h-4" /> Open Duty Ledger
                        </Button>
                    </Link>
                </CardContent>
            </Card>

            {/* WORKFLOW CARDS */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
                {workflows.map((wf) => {
                    const Icon = wf.icon;
                    return (
                        <Card key={wf.step} className="flex flex-col justify-between">
                            <div>
                                <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${wf.color}`}>
                                            <Icon className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">Step {wf.step}</span>
                                            <CardTitle className="text-base">{wf.title}</CardTitle>
                                        </div>
                                    </div>
                                    <Badge>{wf.badge}</Badge>
                                </CardHeader>
                                <CardContent className="space-y-2.5">
                                    {wf.points.map((pt, idx) => (
                                        <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                            <span>{pt}</span>
                                        </div>
                                    ))}
                                </CardContent>
                            </div>
                            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 rounded-b-2xl flex justify-end">
                                <Link href={wf.href} className="text-xs font-bold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1">
                                    {wf.linkText} <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                            </div>
                        </Card>
                    );
                })}
            </div>

            {/* ACCOUNTING CHEAT SHEET */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <ReceiptText className="w-4 h-4 text-emerald-600" />
                        Simple Accounting Terms Cheat Sheet
                    </CardTitle>
                    <CardDescription>Quick meaning of each money column in the software</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                            <p className="font-bold text-emerald-900">Office Fee (Commission)</p>
                            <p className="text-emerald-800 mt-1">Agency service charge earned by Karuthal Care (e.g. ₹1,500 or ₹2,000).</p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
                            <p className="font-bold text-blue-900">Customer Paid / Due</p>
                            <p className="text-blue-800 mt-1">Total money received from patient&apos;s family vs. remaining amount to collect.</p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200">
                            <p className="font-bold text-purple-900">Staff Salary / Due</p>
                            <p className="text-purple-800 mt-1">Total salary earned by nurses across shifts minus advances already paid.</p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                            <p className="font-bold text-slate-900">Credit (+) vs Debit (-)</p>
                            <p className="text-slate-700 mt-1">Credit = Money coming IN to office. Debit = Money going OUT to nurses/food.</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </AdminLayout>
    );
}
