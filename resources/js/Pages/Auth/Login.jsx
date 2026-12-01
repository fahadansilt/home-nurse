import React, { useState } from 'react';
import Checkbox from '@/Components/Checkbox';
import InputError from '@/Components/InputError';
import { Button } from '@/Components/ui/button';
import { Input, Label } from '@/Components/ui/input';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    Eye,
    EyeOff,
    HeartHandshake,
    Lock,
    Mail,
    MapPin,
    Phone,
    ShieldCheck,
} from 'lucide-react';

export default function Login({ status, canResetPassword }) {
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#FCFBF7]">
            <Head title="Admin Login - Karuthal Care" />

            {/* LEFT BRAND SHOWCASE PANEL */}
            <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-12 bg-gradient-to-br from-[#0F3D2A] via-[#155239] to-[#0B2B1E] text-[#FCFBF7] overflow-hidden">
                <div
                    className="absolute inset-0 opacity-15 pointer-events-none"
                    style={{
                        backgroundImage:
                            'radial-gradient(circle at 20% 20%, #E6B45C 0%, transparent 45%), radial-gradient(circle at 80% 80%, #34D399 0%, transparent 45%)',
                    }}
                />

                <div className="relative z-10 flex items-center justify-between">
                    <Link href="/" className="inline-flex items-center gap-3">
                        <span className="w-11 h-11 rounded-xl bg-white/10 border border-white/20 grid place-items-center text-[#E6B45C]">
                            <HeartHandshake className="w-6 h-6" />
                        </span>
                        <div>
                            <span className="font-serif-hs text-xl font-bold tracking-tight block leading-tight">
                                Karuthal Care
                            </span>
                            <span className="text-[11px] text-emerald-200/80 font-medium">
                                Home Nurse &amp; Ambulance Service
                            </span>
                        </div>
                    </Link>

                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/10 border border-white/15 px-3 py-1 rounded-full text-emerald-100">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#E6B45C]" /> Office Portal
                    </span>
                </div>

                <div className="relative z-10 space-y-6 my-auto py-8">
                    <div className="space-y-3">
                        <p className="text-xs font-bold uppercase tracking-widest text-[#E6B45C]">
                            Care Coordination &amp; Accounting
                        </p>
                        <h1 className="font-serif-hs text-4xl font-semibold leading-tight text-white">
                            Trusted care, coordinated with precision.
                        </h1>
                        <p className="font-ml text-base text-emerald-100/90" lang="ml">
                            ആശ്വാസം പകരുന്ന കൈകൾ.... സുരക്ഷിത യാത്ര....
                        </p>
                    </div>

                    <div className="rounded-2xl overflow-hidden border border-white/15 bg-white/5 shadow-2xl max-w-md">
                        <img
                            src="/images/karuthal-care-home-nurse.jpg"
                            alt="Karuthal Care Nurse"
                            className="w-full h-48 object-cover object-center"
                        />
                        <div className="p-4 grid grid-cols-2 gap-3 text-xs bg-black/20">
                            <div className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-[#E6B45C] shrink-0" />
                                <span>Duty &amp; Shift Ledger</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-[#E6B45C] shrink-0" />
                                <span>Cashbook &amp; GPay</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-[#E6B45C] shrink-0" />
                                <span>Nurse Directory</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-[#E6B45C] shrink-0" />
                                <span>Web Leads Inbox</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="relative z-10 flex items-center justify-between text-xs text-emerald-100/80 pt-6 border-t border-white/15">
                    <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#E6B45C]" /> Near Kalamassery Medical College, Ernakulam
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-bold text-white">
                        <Phone className="w-3.5 h-3.5 text-[#E6B45C]" /> +91 97474 06384
                    </span>
                </div>
            </div>

            {/* RIGHT LOGIN FORM PANEL */}
            <div className="lg:col-span-6 flex flex-col justify-center items-center p-6 sm:p-10">
                <div className="w-full max-w-md space-y-6">
                    {/* Mobile Brand Header */}
                    <div className="lg:hidden text-center space-y-2">
                        <div className="w-12 h-12 mx-auto rounded-xl bg-[#176042] flex items-center justify-center text-white shadow-md">
                            <HeartHandshake className="w-6 h-6" />
                        </div>
                        <h1 className="font-serif-hs text-2xl font-bold text-[#182C23]">Karuthal Care</h1>
                        <p className="text-xs text-[#4D6659]">Admin Operations &amp; Ledger Portal</p>
                    </div>

                    <div className="bg-white rounded-2xl shadow-xl border border-slate-200/90 p-6 sm:p-8 space-y-6">
                        <div className="space-y-1.5">
                            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#176042] bg-[#E5F2EA] px-2.5 py-0.5 rounded-full">
                                <Lock className="w-3 h-3" /> Administrator Access
                            </div>
                            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                                Welcome back
                            </h2>
                            <p className="text-xs text-slate-500">
                                Sign in to manage patient bookings, nurse handovers, and office accounting.
                            </p>
                        </div>

                        {status && (
                            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
                                {status}
                            </div>
                        )}

                        <form onSubmit={submit} className="space-y-4">
                            <div>
                                <Label htmlFor="email">Email Address</Label>
                                <div className="relative">
                                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                                    <Input
                                        id="email"
                                        type="email"
                                        name="email"
                                        value={data.email}
                                        autoComplete="username"
                                        autoFocus
                                        onChange={(e) => setData('email', e.target.value)}
                                        placeholder="admin@karuthalcare.com"
                                        className="pl-9 h-10"
                                    />
                                </div>
                                <InputError message={errors.email} className="mt-1.5" />
                            </div>

                            <div>
                                <Label htmlFor="password">Password</Label>
                                <div className="relative">
                                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                                    <Input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        name="password"
                                        value={data.password}
                                        autoComplete="current-password"
                                        onChange={(e) => setData('password', e.target.value)}
                                        placeholder="••••••••"
                                        className="pl-9 pr-10 h-10"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 p-0.5"
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                                <InputError message={errors.password} className="mt-1.5" />
                            </div>

                            <div className="flex items-center justify-between pt-1">
                                <label className="flex items-center cursor-pointer">
                                    <Checkbox
                                        name="remember"
                                        checked={data.remember}
                                        onChange={(e) => setData('remember', e.target.checked)}
                                    />
                                    <span className="ms-2 text-xs text-slate-600 font-medium">Keep me signed in</span>
                                </label>

                                {canResetPassword && (
                                    <Link
                                        href={route('password.request')}
                                        className="text-xs font-semibold text-[#176042] hover:underline"
                                    >
                                        Forgot password?
                                    </Link>
                                )}
                            </div>

                            <Button
                                type="submit"
                                className="w-full h-11 bg-[#176042] hover:bg-[#114B33] text-white text-sm font-bold shadow-md shadow-emerald-900/15"
                                disabled={processing}
                            >
                                {processing ? 'Signing in...' : 'Sign In to Admin Portal'}
                            </Button>
                        </form>

                        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                            <Link href="/" className="inline-flex items-center font-semibold text-slate-700 hover:text-[#176042]">
                                <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Public Website
                            </Link>
                            <a href="tel:9747406384" className="inline-flex items-center font-semibold text-[#176042] hover:underline">
                                <Phone className="w-3 h-3 mr-1" /> 97474 06384
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
