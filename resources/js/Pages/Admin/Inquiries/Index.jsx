import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Card, CardContent } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Dialog } from '@/Components/ui/dialog';
import { Input, Label, Select } from '@/Components/ui/input';
import { formatDateTime } from '@/lib/utils';
import { Phone, MessageSquare, MapPin, ArrowRightCircle } from 'lucide-react';

function mapServiceType(serviceNeeded = '') {
    const s = serviceNeeded.toLowerCase();
    if (s.includes('home')) return 'home_care';
    if (s.includes('delivery') || s.includes('postnatal')) return 'delivery_care';
    if (s.includes('ambulance')) return 'ambulance';
    return 'hospital_duty';
}

export default function InquiriesIndex({ inquiries = [], staffList = [], filters = {} }) {
    const [selectedStatus, setSelectedStatus] = useState(filters.status || 'all');
    const [convertInquiry, setConvertInquiry] = useState(null);

    const convertForm = useForm({
        patient_name: '',
        patient_gender: 'male',
        patient_age: '',
        bystander_name: '',
        bystander_phone: '',
        service_type: 'hospital_duty',
        location_name: '',
        ward: '',
        duty_start_date: new Date().toISOString().split('T')[0],
        staff_id: staffList[0]?.id || '',
        duty_days_count: '28',
        duty_days_display: '28 days',
        shift_salary: '23000',
        office_charge: '2000',
        total_customer_charge: '25000',
        customer_advance_paid: '2000',
    });

    const handleFilter = (status) => {
        setSelectedStatus(status);
        router.get('/admin/inquiries', { status }, { preserveState: true });
    };

    const updateStatus = (id, newStatus) => {
        router.patch(`/admin/inquiries/${id}/status`, { status: newStatus }, { preserveScroll: true });
    };

    const openConvertModal = (inq) => {
        setConvertInquiry(inq);
        convertForm.setData({
            patient_name: inq.name || '',
            patient_gender: inq.patient_gender || 'male',
            patient_age: inq.patient_age || '',
            bystander_name: inq.name || '',
            bystander_phone: inq.phone || '',
            service_type: mapServiceType(inq.service_needed),
            location_name: inq.location || '',
            ward: '',
            duty_start_date: inq.preferred_start_date ? String(inq.preferred_start_date).slice(0, 10) : new Date().toISOString().split('T')[0],
            staff_id: staffList[0]?.id || '',
            duty_days_count: '28',
            duty_days_display: '28 days',
            shift_salary: '23000',
            office_charge: '2000',
            total_customer_charge: '25000',
            customer_advance_paid: '2000',
        });
    };

    const handleConvertSubmit = (e) => {
        e.preventDefault();
        if (!convertInquiry) return;
        convertForm.post(`/admin/inquiries/${convertInquiry.id}/convert`, {
            onSuccess: () => setConvertInquiry(null),
        });
    };

    return (
        <AdminLayout
            title="Website Service Inquiries & Leads"
            subtitle="Requests submitted from your public landing page — call back or convert into an active duty booking in 1 click"
        >
            <Head title="Website Inquiries - Karuthal Care" />

            {/* STATUS FILTER TABS */}
            <div className="bg-white p-1.5 sm:p-2 rounded-2xl border border-slate-200/80 mb-5 sm:mb-6 shadow-sm overflow-x-auto">
                <div className="flex gap-1.5 min-w-max">
                    {[
                        { key: 'all', label: 'All Inquiries' },
                        { key: 'new', label: 'New / Unattended' },
                        { key: 'contacted', label: 'Contacted' },
                        { key: 'converted', label: 'Converted to Duty' },
                        { key: 'closed', label: 'Closed' },
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => handleFilter(tab.key)}
                            className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                                selectedStatus === tab.key
                                    ? 'bg-blue-600 text-white shadow-sm'
                                    : 'text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* INQUIRIES GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {inquiries.length === 0 ? (
                    <Card className="col-span-full p-12 text-center text-slate-400">
                        No inquiries found in this status category.
                    </Card>
                ) : (
                    inquiries.map((inq) => (
                        <Card key={inq.id} className="flex flex-col justify-between">
                            <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
                                <div className="space-y-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <h4 className="font-extrabold text-slate-900 text-base">{inq.name}</h4>
                                            <span className="text-[11px] text-slate-400 block">
                                                Received {formatDateTime(inq.created_at)}
                                            </span>
                                        </div>
                                        <Badge
                                            variant={
                                                inq.status === 'new'
                                                    ? 'destructive'
                                                    : inq.status === 'contacted'
                                                      ? 'warning'
                                                      : inq.status === 'converted'
                                                        ? 'success'
                                                        : 'secondary'
                                            }
                                        >
                                            {inq.status}
                                        </Badge>
                                    </div>

                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs space-y-1.5">
                                        <p className="font-bold text-blue-700">
                                            Service: <span className="text-slate-800">{inq.service_needed}</span>
                                        </p>
                                        <p className="flex items-center text-slate-600">
                                            <MapPin className="w-3.5 h-3.5 mr-1 text-rose-500 shrink-0" />
                                            <span>{inq.location}</span>
                                        </p>
                                        {(inq.patient_age || inq.patient_gender) && (
                                            <p className="text-slate-500 text-[11px]">
                                                Patient: {inq.patient_age ? `${inq.patient_age} yrs, ` : ''}{inq.patient_gender || ''}
                                            </p>
                                        )}
                                        {inq.message && (
                                            <p className="text-slate-600 italic pt-1.5 border-t border-slate-200/80">
                                                &ldquo;{inq.message}&rdquo;
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-2.5 pt-2">
                                    <div className="flex items-center space-x-2">
                                        <a
                                            href={`tel:${inq.phone}`}
                                            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 sm:py-2 rounded-xl text-xs flex items-center justify-center space-x-1.5 transition-colors"
                                        >
                                            <Phone className="w-3.5 h-3.5" />
                                            <span>Call: {inq.phone}</span>
                                        </a>
                                        <a
                                            href={`https://wa.me/91${inq.phone}?text=Hello%20${encodeURIComponent(inq.name)},%20this%20is%20Karuthal%20Care%20Home%20Nurse%20Service%20regarding%20your%20inquiry.`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="bg-emerald-100 hover:bg-emerald-200 text-emerald-800 px-3 py-2.5 sm:p-2 rounded-xl transition-colors flex items-center justify-center"
                                            title="WhatsApp"
                                        >
                                            <MessageSquare className="w-4 h-4" />
                                        </a>
                                    </div>

                                    {inq.status !== 'converted' && (
                                        <Button
                                            size="sm"
                                            className="w-full h-10 sm:h-9"
                                            onClick={() => openConvertModal(inq)}
                                        >
                                            <ArrowRightCircle className="w-3.5 h-3.5" />
                                            Convert to Duty Booking
                                        </Button>
                                    )}

                                    <div className="flex items-center justify-between text-xs sm:text-[11px] pt-1">
                                        <span className="text-slate-500 font-medium">Status:</span>
                                        <Select
                                            value={inq.status}
                                            onChange={(e) => updateStatus(inq.id, e.target.value)}
                                            className="w-auto h-9 sm:h-7 text-xs font-semibold"
                                        >
                                            <option value="new">New</option>
                                            <option value="contacted">Contacted</option>
                                            <option value="converted">Converted to Duty</option>
                                            <option value="closed">Closed</option>
                                        </Select>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>

            {/* MODAL: CONVERT INQUIRY TO BOOKING */}
            <Dialog
                open={!!convertInquiry}
                onClose={() => setConvertInquiry(null)}
                title="Convert Website Lead to Duty Booking"
                description="Review details, assign a nurse, and save directly into the Duty Ledger."
                maxWidth="max-w-xl"
            >
                <form onSubmit={handleConvertSubmit} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <Label>Patient Name *</Label>
                            <Input required value={convertForm.data.patient_name} onChange={(e) => convertForm.setData('patient_name', e.target.value)} />
                        </div>
                        <div>
                            <Label>Gender *</Label>
                            <Select value={convertForm.data.patient_gender} onChange={(e) => convertForm.setData('patient_gender', e.target.value)}>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                                <option value="other">Other</option>
                            </Select>
                        </div>
                        <div>
                            <Label>Age</Label>
                            <Input type="number" value={convertForm.data.patient_age} onChange={(e) => convertForm.setData('patient_age', e.target.value)} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <Label>Bystander Name *</Label>
                            <Input required value={convertForm.data.bystander_name} onChange={(e) => convertForm.setData('bystander_name', e.target.value)} />
                        </div>
                        <div>
                            <Label>Phone Number *</Label>
                            <Input required value={convertForm.data.bystander_phone} onChange={(e) => convertForm.setData('bystander_phone', e.target.value)} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <Label>Care Type *</Label>
                            <Select value={convertForm.data.service_type} onChange={(e) => convertForm.setData('service_type', e.target.value)}>
                                <option value="hospital_duty">Hospital Duty</option>
                                <option value="home_care">Home Care</option>
                                <option value="delivery_care">Delivery Care</option>
                                <option value="ambulance">Ambulance</option>
                            </Select>
                        </div>
                        <div>
                            <Label>Hospital / Address *</Label>
                            <Input required value={convertForm.data.location_name} onChange={(e) => convertForm.setData('location_name', e.target.value)} />
                        </div>
                        <div>
                            <Label>Ward</Label>
                            <Input value={convertForm.data.ward} onChange={(e) => convertForm.setData('ward', e.target.value)} placeholder="ICU / Ward" />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <Label>Assign Staff Nurse *</Label>
                            <Select value={convertForm.data.staff_id} onChange={(e) => convertForm.setData('staff_id', e.target.value)}>
                                {staffList.map((s) => (
                                    <option key={s.id} value={s.id}>{s.name} ({s.district || 'Nurse'})</option>
                                ))}
                            </Select>
                        </div>
                        <div>
                            <Label>Start Date *</Label>
                            <Input type="date" required value={convertForm.data.duty_start_date} onChange={(e) => convertForm.setData('duty_start_date', e.target.value)} />
                        </div>
                        <div>
                            <Label>Duty Days *</Label>
                            <Input
                                type="number"
                                step="0.5"
                                min="0.5"
                                required
                                value={convertForm.data.duty_days_count}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    const n = Number(val);
                                    convertForm.setData({
                                        ...convertForm.data,
                                        duty_days_count: val,
                                        duty_days_display: !Number.isNaN(n) && n > 0 ? `${n} ${n === 1 ? 'day' : 'days'}` : convertForm.data.duty_days_display,
                                    });
                                }}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                            <Label>Total Bill (₹) *</Label>
                            <Input type="number" required value={convertForm.data.total_customer_charge} onChange={(e) => convertForm.setData('total_customer_charge', e.target.value)} />
                        </div>
                        <div>
                            <Label>Office Fee (₹) *</Label>
                            <Input type="number" required value={convertForm.data.office_charge} onChange={(e) => convertForm.setData('office_charge', e.target.value)} />
                        </div>
                        <div>
                            <Label>Cust Adv (₹)</Label>
                            <Input type="number" value={convertForm.data.customer_advance_paid} onChange={(e) => convertForm.setData('customer_advance_paid', e.target.value)} />
                        </div>
                        <div>
                            <Label>Staff Sal (₹) *</Label>
                            <Input type="number" required value={convertForm.data.shift_salary} onChange={(e) => convertForm.setData('shift_salary', e.target.value)} />
                        </div>
                    </div>

                    <Button type="submit" disabled={convertForm.processing} className="w-full">
                        {convertForm.processing ? 'Converting...' : 'Confirm & Create Duty Booking'}
                    </Button>
                </form>
            </Dialog>
        </AdminLayout>
    );
}
