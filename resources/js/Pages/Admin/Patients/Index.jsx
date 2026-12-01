import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Card, CardContent } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Dialog } from '@/Components/ui/dialog';
import { Input, Label, Select, Textarea } from '@/Components/ui/input';
import { formatDate } from '@/lib/utils';
import { Search, Phone, MapPin, Edit3, UserPlus, Eye, Printer } from 'lucide-react';

export default function PatientsIndex({ patients = [], filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [category, setCategory] = useState(filters.category || 'all');

    const [selectedPatient, setSelectedPatient] = useState(null);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isAddContactOpen, setIsAddContactOpen] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);

    const editForm = useForm({
        name: '',
        gender: 'male',
        age: '',
        category: 'general_care',
        city_area: '',
        medical_notes: '',
    });

    const contactForm = useForm({
        name: '',
        relationship: 'family',
        phone: '',
        alternate_phone: '',
        is_primary: false,
    });

    const applyFilter = (newCategory, newSearch) => {
        router.get(
            '/admin/patients',
            {
                category: newCategory !== undefined ? newCategory : category,
                search: newSearch !== undefined ? newSearch : search,
            },
            { preserveState: true }
        );
    };

    const openEditModal = (p) => {
        setSelectedPatient(p);
        editForm.setData({
            name: p.name || '',
            gender: p.gender || 'unknown',
            age: p.age || '',
            category: p.category || 'general_care',
            city_area: p.city_area || '',
            medical_notes: p.medical_notes || '',
        });
        setIsEditOpen(true);
    };

    const handleUpdatePatient = (e) => {
        e.preventDefault();
        if (!selectedPatient) return;
        editForm.put(`/admin/patients/${selectedPatient.id}`, {
            onSuccess: () => setIsEditOpen(false),
        });
    };

    const openAddContactModal = (p) => {
        setSelectedPatient(p);
        contactForm.reset();
        setIsAddContactOpen(true);
    };

    const handleAddContact = (e) => {
        e.preventDefault();
        if (!selectedPatient) return;
        contactForm.post(`/admin/patients/${selectedPatient.id}/contacts`, {
            onSuccess: () => setIsAddContactOpen(false),
        });
    };

    return (
        <AdminLayout
            title="Patients & Bystander Directory"
            subtitle="Complete patient profiles, care categories, and multiple family phone contacts"
            headerActions={
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                    <Printer className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Print</span>
                </Button>
            }
        >
            <Head title="Patients Directory - Karuthal Care" />

            {/* PRINT HEADER */}
            <div className="hidden print:block mb-4 border-b-2 border-slate-900 pb-3">
                <div className="flex items-start justify-between">
                    <div>
                        <h2 className="text-xl font-black text-slate-900">KARUTHAL CARE HOME NURSE SERVICE</h2>
                        <p className="text-[11px] text-slate-700">Near Kalamassery Medical College, Ernakulam &bull; Ph: 9747406384</p>
                    </div>
                    <div className="text-right text-[11px]">
                        <p className="font-bold uppercase tracking-wider text-slate-900">PATIENTS &amp; BYSTANDERS DIRECTORY ({patients.length})</p>
                        <p className="text-slate-600">Printed: {new Date().toLocaleDateString('en-IN')}</p>
                    </div>
                </div>
            </div>

            {/* SEARCH & FILTER BAR */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/80 mb-5 sm:mb-6 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 print:hidden">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        applyFilter(category, search);
                    }}
                    className="flex items-center gap-2 w-full lg:max-w-md"
                >
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 sm:top-2.5" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search patient, bystander, phone, address..."
                            className="pl-9 bg-slate-50 text-sm sm:text-xs"
                        />
                    </div>
                    <Button type="submit" size="sm" variant="secondary" className="shrink-0">
                        Search
                    </Button>
                </form>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5">
                    <Select
                        value={category}
                        onChange={(e) => {
                            setCategory(e.target.value);
                            applyFilter(e.target.value, search);
                        }}
                        className="flex-1 sm:flex-initial sm:w-auto text-xs bg-slate-50 font-semibold"
                    >
                        <option value="all">All Categories</option>
                        <option value="general_care">General Care</option>
                        <option value="elderly_care">Elderly Care</option>
                        <option value="bed_ridden">Bed Ridden</option>
                        <option value="post_surgery">Post Surgery</option>
                        <option value="delivery_maternity">Delivery / Maternity</option>
                        <option value="icu_critical">ICU / Critical</option>
                        <option value="physiotherapy_support">Physiotherapy Support</option>
                    </Select>
                    <Badge variant="secondary" className="shrink-0">Total: {patients.length}</Badge>
                </div>
            </div>

            {/* MOBILE PATIENT CARDS */}
            <div className="md:hidden space-y-3 mb-4 print:hidden">
                {patients.length === 0 ? (
                    <Card>
                        <CardContent className="py-12 text-center text-sm text-slate-400">
                            No patients match your search.
                        </CardContent>
                    </Card>
                ) : (
                    patients.map((p) => (
                        <Card key={`mobile-${p.id}`}>
                            <CardContent className="p-3.5 space-y-3">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <h4 className="font-extrabold text-slate-900 text-base truncate">{p.name}</h4>
                                        <p className="text-xs text-slate-500 mt-0.5 capitalize">
                                            {p.gender || 'Unknown'}{p.age ? ` • ${p.age} yrs` : ''} &bull;{' '}
                                            <span className="inline-flex items-center">
                                                <MapPin className="w-3 h-3 mr-0.5 text-rose-500 inline" />
                                                {p.city_area || 'Ernakulam'}
                                            </span>
                                        </p>
                                    </div>
                                    <Badge className="shrink-0">{p.category.replaceAll('_', ' ')}</Badge>
                                </div>

                                {p.medical_notes && (
                                    <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-100">
                                        {p.medical_notes}
                                    </p>
                                )}

                                {(p.contacts || []).length > 0 && (
                                    <div className="space-y-1.5 pt-2 border-t border-slate-100">
                                        {p.contacts.map((c) => (
                                            <div key={c.id} className="flex items-center justify-between gap-2 text-xs">
                                                <span className="text-slate-700 truncate">
                                                    <strong>{c.name}</strong> ({c.relationship})
                                                </span>
                                                <a
                                                    href={`tel:${c.phone}`}
                                                    className="inline-flex items-center gap-1 font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg shrink-0"
                                                >
                                                    <Phone className="w-3 h-3" /> {c.phone}
                                                </a>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                                    <span>Duty Cases</span>
                                    <span className="font-bold text-indigo-700">{p.bookings?.length ?? 0} bookings</span>
                                </div>

                                <div className="grid grid-cols-3 gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="w-full"
                                        onClick={() => {
                                            setSelectedPatient(p);
                                            setIsHistoryOpen(true);
                                        }}
                                    >
                                        <Eye className="w-3.5 h-3.5" /> Cases
                                    </Button>
                                    <Button variant="secondary" size="sm" className="w-full" onClick={() => openEditModal(p)}>
                                        <Edit3 className="w-3.5 h-3.5" /> Edit
                                    </Button>
                                    <Button variant="outline" size="sm" className="w-full text-blue-700 border-blue-200 bg-blue-50/50" onClick={() => openAddContactModal(p)}>
                                        <UserPlus className="w-3.5 h-3.5" /> Contact
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>

            {/* PATIENTS TABLE (Desktop & Print) */}
            <Card className="hidden md:block print:block overflow-hidden print:overflow-visible print:border-0 print:shadow-none print:rounded-none">
                <div className="overflow-x-auto print:overflow-visible">
                    <table className="w-full text-left text-xs print:text-[10px]">
                        <thead className="bg-slate-900 text-white uppercase text-[11px] font-bold print:bg-slate-100 print:text-slate-900 print:border-y-2 print:border-slate-900">
                            <tr>
                                <th className="py-3.5 px-4 print:py-2 print:px-2">Patient Name</th>
                                <th className="py-3.5 px-4 print:py-2 print:px-2">Gender &amp; Age</th>
                                <th className="py-3.5 px-4 print:py-2 print:px-2">Care Category</th>
                                <th className="py-3.5 px-4 print:py-2 print:px-2">Location / Area</th>
                                <th className="py-3.5 px-4 print:py-2 print:px-2">Bystander Contacts</th>
                                <th className="py-3.5 px-4 print:py-2 print:px-2">Duty Cases</th>
                                <th className="py-3.5 px-4 text-center print:hidden">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {patients.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="py-12 text-center text-slate-400">
                                        No patients match your search.
                                    </td>
                                </tr>
                            ) : (
                                patients.map((p) => (
                                    <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                                        <td className="py-3 px-4">
                                            <span className="font-bold text-slate-900 text-sm block">{p.name}</span>
                                            {p.medical_notes && (
                                                <span className="text-[10px] text-slate-500 line-clamp-1">{p.medical_notes}</span>
                                            )}
                                        </td>
                                        <td className="py-3 px-4">
                                            <span className="capitalize font-semibold text-slate-700">{p.gender || 'Unknown'}</span>
                                            {p.age && <span className="text-slate-500 ml-1">({p.age} yrs)</span>}
                                        </td>
                                        <td className="py-3 px-4">
                                            <Badge>{p.category.replaceAll('_', ' ')}</Badge>
                                        </td>
                                        <td className="py-3 px-4 text-slate-600">
                                            <div className="flex items-center space-x-1">
                                                <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                                                <span>{p.city_area || 'Ernakulam'}</span>
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 space-y-1">
                                            {(p.contacts || []).map((c) => (
                                                <div key={c.id} className="text-[11px]">
                                                    <span className="font-semibold text-slate-800">
                                                        {c.name} ({c.relationship}):{' '}
                                                    </span>
                                                    <a href={`tel:${c.phone}`} className="font-bold text-blue-600 hover:underline inline-flex items-center">
                                                        <Phone className="w-2.5 h-2.5 mr-0.5" /> {c.phone}
                                                    </a>
                                                </div>
                                            ))}
                                        </td>
                                        <td className="py-3 px-4 font-bold text-indigo-700">
                                            {p.bookings?.length ?? 0} bookings
                                        </td>
                                        <td className="py-3 px-4 text-center print:hidden">
                                            <div className="flex items-center justify-center gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    title="View Booking History"
                                                    onClick={() => {
                                                        setSelectedPatient(p);
                                                        setIsHistoryOpen(true);
                                                    }}
                                                >
                                                    <Eye className="w-3.5 h-3.5" />
                                                </Button>
                                                <Button variant="ghost" size="icon" title="Edit Patient" onClick={() => openEditModal(p)}>
                                                    <Edit3 className="w-3.5 h-3.5" />
                                                </Button>
                                                <Button variant="ghost" size="icon" title="Add Family Contact" onClick={() => openAddContactModal(p)}>
                                                    <UserPlus className="w-3.5 h-3.5 text-blue-600" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* MODAL: EDIT PATIENT */}
            <Dialog
                open={isEditOpen && !!selectedPatient}
                onClose={() => setIsEditOpen(false)}
                title={`Edit Patient: ${selectedPatient?.name || ''}`}
                maxWidth="max-w-md"
            >
                <form onSubmit={handleUpdatePatient} className="space-y-3.5">
                    <div>
                        <Label>Patient Name *</Label>
                        <Input required value={editForm.data.name} onChange={(e) => editForm.setData('name', e.target.value)} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label>Gender</Label>
                            <Select value={editForm.data.gender} onChange={(e) => editForm.setData('gender', e.target.value)}>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                                <option value="other">Other</option>
                                <option value="unknown">Unknown</option>
                            </Select>
                        </div>
                        <div>
                            <Label>Age</Label>
                            <Input type="number" value={editForm.data.age} onChange={(e) => editForm.setData('age', e.target.value)} />
                        </div>
                    </div>
                    <div>
                        <Label>Care Category</Label>
                        <Select value={editForm.data.category} onChange={(e) => editForm.setData('category', e.target.value)}>
                            <option value="general_care">General Care</option>
                            <option value="elderly_care">Elderly Care</option>
                            <option value="bed_ridden">Bed Ridden</option>
                            <option value="post_surgery">Post Surgery</option>
                            <option value="delivery_maternity">Delivery / Maternity</option>
                            <option value="icu_critical">ICU / Critical</option>
                            <option value="physiotherapy_support">Physiotherapy Support</option>
                        </Select>
                    </div>
                    <div>
                        <Label>Location / City Area</Label>
                        <Input value={editForm.data.city_area} onChange={(e) => editForm.setData('city_area', e.target.value)} />
                    </div>
                    <div>
                        <Label>Medical Notes</Label>
                        <Textarea value={editForm.data.medical_notes} onChange={(e) => editForm.setData('medical_notes', e.target.value)} placeholder="Tube feeding, oxygen, diabetes, etc." />
                    </div>
                    <Button type="submit" disabled={editForm.processing} className="w-full">
                        {editForm.processing ? 'Saving...' : 'Update Patient'}
                    </Button>
                </form>
            </Dialog>

            {/* MODAL: ADD CONTACT */}
            <Dialog
                open={isAddContactOpen && !!selectedPatient}
                onClose={() => setIsAddContactOpen(false)}
                title={`Add Contact for ${selectedPatient?.name || ''}`}
                description="Add another bystander, spouse, or family phone number."
                maxWidth="max-w-md"
            >
                <form onSubmit={handleAddContact} className="space-y-3.5">
                    <div>
                        <Label>Contact Name *</Label>
                        <Input required value={contactForm.data.name} onChange={(e) => contactForm.setData('name', e.target.value)} placeholder="e.g. Wife / Son Name" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label>Relationship *</Label>
                            <Input required value={contactForm.data.relationship} onChange={(e) => contactForm.setData('relationship', e.target.value)} placeholder="wife, son, brother" />
                        </div>
                        <div>
                            <Label>Phone *</Label>
                            <Input required value={contactForm.data.phone} onChange={(e) => contactForm.setData('phone', e.target.value)} placeholder="10-digit mobile" />
                        </div>
                    </div>
                    <div>
                        <Label>Alternate Phone</Label>
                        <Input value={contactForm.data.alternate_phone} onChange={(e) => contactForm.setData('alternate_phone', e.target.value)} />
                    </div>
                    <Button type="submit" disabled={contactForm.processing} className="w-full">
                        {contactForm.processing ? 'Saving...' : 'Save Contact'}
                    </Button>
                </form>
            </Dialog>

            {/* MODAL: BOOKING HISTORY */}
            <Dialog
                open={isHistoryOpen && !!selectedPatient}
                onClose={() => setIsHistoryOpen(false)}
                title={`${selectedPatient?.name} — Case History`}
            >
                <div className="space-y-3">
                    {selectedPatient?.bookings?.length ? (
                        selectedPatient.bookings.map((b) => (
                            <div key={b.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                                <div className="flex items-center justify-between">
                                    <span className="font-mono font-bold text-blue-700">{b.booking_code}</span>
                                    <Badge variant={b.status === 'active' ? 'success' : 'secondary'}>{b.status}</Badge>
                                </div>
                                <p className="font-semibold text-slate-800">{b.location_name} {b.ward ? `• ${b.ward}` : ''}</p>
                                <p className="text-slate-500">Started: {formatDate(b.duty_start_date)} &bull; {b.shifts?.length || 0} staff shifts</p>
                            </div>
                        ))
                    ) : (
                        <p className="text-xs text-slate-400 text-center py-6">No booking history.</p>
                    )}
                </div>
            </Dialog>
        </AdminLayout>
    );
}
