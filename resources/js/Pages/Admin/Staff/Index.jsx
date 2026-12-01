import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Card, CardContent } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Dialog } from '@/Components/ui/dialog';
import { Input, Label, Select, Textarea } from '@/Components/ui/input';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Search, UserPlus, Phone, MapPin, Edit3, Eye, Briefcase, Printer } from 'lucide-react';

export default function StaffIndex({ staffList = [], districts = [], filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedDistrict, setSelectedDistrict] = useState(filters.district || 'all');
    const [selectedStatus, setSelectedStatus] = useState(filters.status || 'all');

    const [isAddOpen, setIsAddOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isViewOpen, setIsViewOpen] = useState(false);
    const [selectedStaff, setSelectedStaff] = useState(null);

    const addForm = useForm({
        name: '',
        gender: 'female',
        phone: '',
        alternate_phone: '',
        district: 'Ernakulam',
        role_type: 'staff_nurse',
        notes: '',
    });

    const editForm = useForm({
        name: '',
        gender: 'female',
        phone: '',
        alternate_phone: '',
        district: '',
        role_type: 'staff_nurse',
        is_active: true,
        notes: '',
    });

    const handleCreateStaff = (e) => {
        e.preventDefault();
        addForm.post('/admin/staff', {
            onSuccess: () => {
                setIsAddOpen(false);
                addForm.reset();
            },
        });
    };

    const openEditModal = (nurse) => {
        setSelectedStaff(nurse);
        editForm.setData({
            name: nurse.name || '',
            gender: nurse.gender || 'female',
            phone: nurse.phone || '',
            alternate_phone: nurse.alternate_phone || '',
            district: nurse.district || 'Ernakulam',
            role_type: nurse.role_type || 'staff_nurse',
            is_active: Boolean(nurse.is_active),
            notes: nurse.notes || '',
        });
        setIsEditOpen(true);
    };

    const handleUpdateStaff = (e) => {
        e.preventDefault();
        if (!selectedStaff) return;
        editForm.put(`/admin/staff/${selectedStaff.id}`, {
            onSuccess: () => setIsEditOpen(false),
        });
    };

    const openViewModal = (nurse) => {
        setSelectedStaff(nurse);
        setIsViewOpen(true);
    };

    const handleFilter = (newDistrict, newStatus, newSearch) => {
        router.get(
            '/admin/staff',
            {
                district: newDistrict !== undefined ? newDistrict : selectedDistrict,
                status: newStatus !== undefined ? newStatus : selectedStatus,
                search: newSearch !== undefined ? newSearch : search,
            },
            { preserveState: true }
        );
    };

    return (
        <AdminLayout
            title="Staff & Nurse Registry"
            subtitle="Manage nurses, hospital bystanders, home attendants, districts, and payout history"
            headerActions={
                <div className="flex items-center gap-1.5 sm:gap-2">
                    <Button variant="outline" size="sm" onClick={() => window.print()} className="hidden sm:inline-flex">
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print</span>
                    </Button>
                    <Button size="sm" onClick={() => setIsAddOpen(true)} className="px-2.5 sm:px-3">
                        <UserPlus className="w-4 h-4" />
                        <span className="sm:hidden">Add Staff</span>
                        <span className="hidden sm:inline">Add Nurse / Staff</span>
                    </Button>
                </div>
            }
        >
            <Head title="Staff Directory - Karuthal Care" />

            {/* PRINT HEADER */}
            <div className="hidden print:block mb-4 border-b-2 border-slate-900 pb-3">
                <div className="flex items-start justify-between">
                    <div>
                        <h2 className="text-xl font-black text-slate-900">KARUTHAL CARE HOME NURSE SERVICE</h2>
                        <p className="text-[11px] text-slate-700">Near Kalamassery Medical College, Ernakulam &bull; Ph: 9747406384</p>
                    </div>
                    <div className="text-right text-[11px]">
                        <p className="font-bold uppercase tracking-wider text-slate-900">STAFF &amp; NURSE DIRECTORY ({staffList.length})</p>
                        <p className="text-slate-600">Printed: {new Date().toLocaleDateString('en-IN')}</p>
                    </div>
                </div>
            </div>

            {/* SEARCH & FILTER BAR */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/80 mb-5 sm:mb-6 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 print:hidden">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleFilter(selectedDistrict, selectedStatus, search);
                    }}
                    className="flex items-center gap-2 w-full lg:max-w-md"
                >
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 sm:top-2.5" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search nurse by name, phone, district..."
                            className="pl-9 bg-slate-50 text-sm sm:text-xs"
                        />
                    </div>
                    <Button type="submit" size="sm" variant="secondary" className="shrink-0">
                        Search
                    </Button>
                </form>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                    <Select
                        value={selectedDistrict}
                        onChange={(e) => {
                            setSelectedDistrict(e.target.value);
                            handleFilter(e.target.value, selectedStatus, search);
                        }}
                        className="sm:w-auto text-xs bg-slate-50 font-semibold"
                    >
                        <option value="all">All Districts ({districts.length})</option>
                        {districts.map((d) => (
                            <option key={d} value={d}>{d}</option>
                        ))}
                    </Select>

                    <Select
                        value={selectedStatus}
                        onChange={(e) => {
                            setSelectedStatus(e.target.value);
                            handleFilter(selectedDistrict, e.target.value, search);
                        }}
                        className="sm:w-auto text-xs bg-slate-50 font-semibold"
                    >
                        <option value="all">All Statuses</option>
                        <option value="active">Active Only</option>
                        <option value="inactive">Inactive Only</option>
                    </Select>

                    <Button variant="outline" size="sm" onClick={() => window.print()} className="col-span-2 sm:hidden">
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print Directory</span>
                    </Button>
                </div>
            </div>

            {/* PRINT TABLE (clean directory layout for paper) */}
            <div className="hidden print:block">
                <table className="w-full text-left border-collapse text-[10px]">
                    <thead className="bg-slate-100 text-slate-900 border-y-2 border-slate-900 font-bold uppercase">
                        <tr>
                            <th className="py-2 px-2">Name</th>
                            <th className="py-2 px-2">District</th>
                            <th className="py-2 px-2">Gender</th>
                            <th className="py-2 px-2">Phone</th>
                            <th className="py-2 px-2">Role</th>
                            <th className="py-2 px-2 text-center">Shifts</th>
                            <th className="py-2 px-2 text-right">Earned</th>
                            <th className="py-2 px-2 text-right">Paid</th>
                            <th className="py-2 px-2">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {staffList.map((nurse) => (
                            <tr key={`print-${nurse.id}`}>
                                <td className="py-1.5 px-2 font-bold">{nurse.name}</td>
                                <td className="py-1.5 px-2">{nurse.district || '-'}</td>
                                <td className="py-1.5 px-2 capitalize">{nurse.gender || '-'}</td>
                                <td className="py-1.5 px-2">{nurse.phone}</td>
                                <td className="py-1.5 px-2 capitalize">{(nurse.role_type || 'staff_nurse').replaceAll('_', ' ')}</td>
                                <td className="py-1.5 px-2 text-center">{nurse.shifts_count ?? 0}</td>
                                <td className="py-1.5 px-2 text-right">{formatCurrency(nurse.total_earned)}</td>
                                <td className="py-1.5 px-2 text-right">{formatCurrency(nurse.total_paid)}</td>
                                <td className="py-1.5 px-2">{nurse.is_active ? 'Active' : 'Inactive'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* STAFF GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 print:hidden">
                {staffList.map((nurse) => {
                    const earned = Number(nurse.total_earned || 0);
                    const paid = Number(nurse.total_paid || 0);
                    const balance = Math.max(0, earned - paid);

                    return (
                        <Card key={nurse.id} className="hover:shadow-md transition-shadow">
                            <CardContent className="p-5">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center space-x-3 min-w-0">
                                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-black text-sm shrink-0">
                                            {nurse.name.substring(0, 2).toUpperCase()}
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className="font-bold text-slate-900 text-sm truncate">{nurse.name}</h4>
                                            <span className="text-[11px] font-semibold text-slate-500 flex items-center mt-0.5">
                                                <MapPin className="w-3 h-3 mr-0.5 text-rose-500 shrink-0" />
                                                {nurse.district || 'Kerala'} &bull; <span className="capitalize ml-1">{nurse.gender || 'Staff'}</span>
                                            </span>
                                        </div>
                                    </div>
                                    <Badge variant={nurse.is_active ? 'success' : 'secondary'}>
                                        {nurse.is_active ? 'Active' : 'Inactive'}
                                    </Badge>
                                </div>

                                <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-500">Phone:</span>
                                        <a href={`tel:${nurse.phone}`} className="font-bold text-blue-600 hover:underline flex items-center">
                                            <Phone className="w-3 h-3 mr-1" /> {nurse.phone}
                                        </a>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-500">Role:</span>
                                        <span className="font-semibold text-slate-700 capitalize">{(nurse.role_type || 'staff_nurse').replaceAll('_', ' ')}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-500">Duties &amp; Earned:</span>
                                        <span className="font-bold text-indigo-700">
                                            {nurse.shifts_count ?? 0} shifts &bull; {formatCurrency(earned)}
                                        </span>
                                    </div>
                                    {balance > 0 && (
                                        <div className="flex items-center justify-between">
                                            <span className="text-slate-500">Balance Due:</span>
                                            <span className="font-bold text-rose-600">{formatCurrency(balance)}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2">
                                    <a
                                        href={`tel:${nurse.phone}`}
                                        className="inline-flex items-center justify-center gap-1 h-9 sm:h-8 px-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs transition-colors"
                                    >
                                        <Phone className="w-3.5 h-3.5" /> Call
                                    </a>
                                    <Button variant="outline" size="sm" className="w-full" onClick={() => openViewModal(nurse)}>
                                        <Eye className="w-3.5 h-3.5" /> History
                                    </Button>
                                    <Button variant="secondary" size="sm" className="w-full" onClick={() => openEditModal(nurse)}>
                                        <Edit3 className="w-3.5 h-3.5" /> Edit
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            {/* MODAL: ADD STAFF */}
            <Dialog
                open={isAddOpen}
                onClose={() => setIsAddOpen(false)}
                title="Add Staff Nurse / Attendant"
                description="Register a new nurse or hospital bystander for duty assignments."
                maxWidth="max-w-md"
            >
                <form onSubmit={handleCreateStaff} className="space-y-3.5">
                    <div>
                        <Label>Full Name *</Label>
                        <Input required value={addForm.data.name} onChange={(e) => addForm.setData('name', e.target.value)} placeholder="e.g. Sreeja Thrissur" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label>Gender</Label>
                            <Select value={addForm.data.gender} onChange={(e) => addForm.setData('gender', e.target.value)}>
                                <option value="female">Female</option>
                                <option value="male">Male</option>
                                <option value="other">Other</option>
                            </Select>
                        </div>
                        <div>
                            <Label>Home District / City *</Label>
                            <Input required value={addForm.data.district} onChange={(e) => addForm.setData('district', e.target.value)} placeholder="e.g. Ernakulam, Idukki" />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label>Phone Number *</Label>
                            <Input type="tel" required value={addForm.data.phone} onChange={(e) => addForm.setData('phone', e.target.value)} placeholder="10 digits" />
                        </div>
                        <div>
                            <Label>Alternate Phone</Label>
                            <Input type="tel" value={addForm.data.alternate_phone} onChange={(e) => addForm.setData('alternate_phone', e.target.value)} placeholder="Optional" />
                        </div>
                    </div>
                    <div>
                        <Label>Role / Specialization</Label>
                        <Select value={addForm.data.role_type} onChange={(e) => addForm.setData('role_type', e.target.value)}>
                            <option value="staff_nurse">Staff Nurse</option>
                            <option value="hospital_bystander">Hospital Bystander</option>
                            <option value="home_nurse">Home Nurse</option>
                            <option value="general_attendant">General Attendant</option>
                        </Select>
                    </div>
                    <div>
                        <Label>Notes</Label>
                        <Textarea value={addForm.data.notes} onChange={(e) => addForm.setData('notes', e.target.value)} placeholder="Experience, languages, availability..." />
                    </div>
                    <Button type="submit" disabled={addForm.processing} className="w-full">
                        {addForm.processing ? 'Saving...' : 'Add to Registry'}
                    </Button>
                </form>
            </Dialog>

            {/* MODAL: EDIT STAFF */}
            <Dialog
                open={isEditOpen && !!selectedStaff}
                onClose={() => setIsEditOpen(false)}
                title={`Edit Staff: ${selectedStaff?.name || ''}`}
                description="Update phone number, district, role, or active availability."
                maxWidth="max-w-md"
            >
                <form onSubmit={handleUpdateStaff} className="space-y-3.5">
                    <div>
                        <Label>Full Name *</Label>
                        <Input required value={editForm.data.name} onChange={(e) => editForm.setData('name', e.target.value)} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label>Gender</Label>
                            <Select value={editForm.data.gender} onChange={(e) => editForm.setData('gender', e.target.value)}>
                                <option value="female">Female</option>
                                <option value="male">Male</option>
                                <option value="other">Other</option>
                            </Select>
                        </div>
                        <div>
                            <Label>Home District / City *</Label>
                            <Input required value={editForm.data.district} onChange={(e) => editForm.setData('district', e.target.value)} />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label>Phone Number *</Label>
                            <Input type="tel" required value={editForm.data.phone} onChange={(e) => editForm.setData('phone', e.target.value)} />
                        </div>
                        <div>
                            <Label>Alternate Phone</Label>
                            <Input type="tel" value={editForm.data.alternate_phone} onChange={(e) => editForm.setData('alternate_phone', e.target.value)} />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label>Role</Label>
                            <Select value={editForm.data.role_type} onChange={(e) => editForm.setData('role_type', e.target.value)}>
                                <option value="staff_nurse">Staff Nurse</option>
                                <option value="hospital_bystander">Hospital Bystander</option>
                                <option value="home_nurse">Home Nurse</option>
                                <option value="general_attendant">General Attendant</option>
                            </Select>
                        </div>
                        <div>
                            <Label>Status</Label>
                            <Select
                                value={editForm.data.is_active ? '1' : '0'}
                                onChange={(e) => editForm.setData('is_active', e.target.value === '1')}
                            >
                                <option value="1">Active (Available)</option>
                                <option value="0">Inactive</option>
                            </Select>
                        </div>
                    </div>
                    <div>
                        <Label>Notes</Label>
                        <Textarea value={editForm.data.notes} onChange={(e) => editForm.setData('notes', e.target.value)} />
                    </div>
                    <Button type="submit" disabled={editForm.processing} className="w-full">
                        {editForm.processing ? 'Updating...' : 'Save Changes'}
                    </Button>
                </form>
            </Dialog>

            {/* MODAL: STAFF DUTY HISTORY */}
            <Dialog
                open={isViewOpen && !!selectedStaff}
                onClose={() => setIsViewOpen(false)}
                title={`${selectedStaff?.name} — Duty & Earnings History`}
                description={`${selectedStaff?.district || 'Kerala'} • ${selectedStaff?.phone}`}
            >
                {selectedStaff && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
                            <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 border border-slate-200">
                                <span className="text-[10px] font-bold text-slate-500 uppercase block">Shifts</span>
                                <span className="text-base sm:text-lg font-black text-slate-900">{selectedStaff.shifts_count ?? 0}</span>
                            </div>
                            <div className="p-2.5 sm:p-3 rounded-xl bg-purple-50 border border-purple-200">
                                <span className="text-[10px] font-bold text-purple-600 uppercase block">Earned</span>
                                <span className="text-sm sm:text-lg font-black text-purple-800">{formatCurrency(selectedStaff.total_earned)}</span>
                            </div>
                            <div className="p-2.5 sm:p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                                <span className="text-[10px] font-bold text-emerald-600 uppercase block">Paid Out</span>
                                <span className="text-sm sm:text-lg font-black text-emerald-800">{formatCurrency(selectedStaff.total_paid)}</span>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <h4 className="text-xs font-bold uppercase text-slate-600 flex items-center gap-1.5">
                                <Briefcase className="w-3.5 h-3.5 text-blue-600" /> Recent Patient Assignments
                            </h4>
                            {selectedStaff.shifts?.length ? (
                                selectedStaff.shifts.map((s) => (
                                    <div key={s.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                                        <div>
                                            <p className="font-bold text-slate-900">
                                                {s.booking?.patient?.name || 'Patient'} ({s.booking?.booking_code})
                                            </p>
                                            <p className="text-[11px] text-slate-500">
                                                {s.booking?.location_name} &bull; {formatDate(s.duty_in_at)} &bull; {s.duty_days_display}
                                            </p>
                                        </div>
                                        <span className="font-black text-purple-700">{formatCurrency(s.shift_salary)}</span>
                                    </div>
                                ))
                            ) : (
                                <p className="text-xs text-slate-400 text-center py-4">No duties recorded yet.</p>
                            )}
                        </div>
                    </div>
                )}
            </Dialog>
        </AdminLayout>
    );
}
