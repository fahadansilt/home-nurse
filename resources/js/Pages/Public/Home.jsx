import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    Ambulance,
    ArrowDownRight,
    ArrowRight,
    Baby,
    Building2,
    Check,
    CheckCircle2,
    Clock3,
    HeartHandshake,
    HeartPulse,
    Lock,
    MapPin,
    MessageCircle,
    Phone,
    ShieldCheck,
    Sparkles,
} from 'lucide-react';

const services = [
    {
        title: 'Home Nurse Service',
        titleMl: 'ഹോം നേഴ്സ് സർവ്വീസ്',
        label: 'At home',
        description:
            'Skilled bedside support, medication reminders, wound care, and recovery assistance—day or night.',
        icon: HeartPulse,
    },
    {
        title: 'Hospital Bystander',
        titleMl: 'ആശുപത്രിയിൽ രോഗിക്ക് കൂട്ടിരിക്കൽ',
        label: 'At hospital',
        description:
            'A dependable companion to stay with your loved one through hospital days and overnight care.',
        icon: Building2,
    },
    {
        title: 'Elderly & Patient Care',
        titleMl: 'രോഗി പരിചരണം',
        label: 'Everyday support',
        description:
            'Gentle help with mobility, hygiene, meals, and companionship at every stage of recovery.',
        icon: HeartHandshake,
    },
    {
        title: 'Mother & Newborn Care',
        titleMl: 'പ്രസവ ശുശ്രൂഷ',
        label: 'Postnatal care',
        description:
            'Thoughtful post-delivery support for mothers and newborns, with care shaped around your family.',
        icon: Baby,
    },
    {
        title: 'Baby & Child Care',
        titleMl: 'കുട്ടികളെ നോക്കൽ',
        label: 'Little ones',
        description:
            'Patient, attentive childcare from trusted caregivers, with comfort and hygiene at the heart of it.',
        icon: Sparkles,
    },
    {
        title: '24/7 Ambulance',
        titleMl: '24 മണിക്കൂറും ആംബുലൻസ് സർവ്വീസ്',
        label: 'Emergency transfers',
        description:
            'Round-the-clock patient transfers with an equipped ambulance and trained emergency attendants.',
        icon: Ambulance,
    },
];

const defaultHospitals = [
    'Kalamassery Medical College',
    'Amrita Hospital, Edappally',
    'Rajagiri Hospital, Aluva',
    'Aster Medcity, Cheranalloor',
    'Sunrise Hospital, Kakkanad',
    'Lissie Hospital, Ernakulam',
    'Little Flower Hospital, Angamaly',
    'MOSC Medical College, Kolenchery',
    'Ernakulam Medical Centre',
    'General Hospital, Ernakulam',
    'SNIMS Hospital, North Paravoor',
    'Kottayam Medical College',
];

export default function Home({
    hospitals = [],
    contactPhone = '9747406384',
    contactLocation = 'Near Kalamassery Medical College, Ernakulam',
}) {
    const cleanPhone = String(contactPhone).replace(/[^0-9]/g, '');
    const telHref = `tel:+91${cleanPhone}`;
    const whatsappHref = `https://wa.me/91${cleanPhone}`;
    const formattedPhone = cleanPhone.length === 10 ? `${cleanPhone.slice(0, 5)} ${cleanPhone.slice(5)}` : contactPhone;

    const [heroSrc, setHeroSrc] = useState('/images/karuthal-care-home-nurse.jpg');

    const { data, setData, post, processing, reset, errors, recentlySuccessful } = useForm({
        name: '',
        phone: '',
        service_needed: 'Home Nurse Service',
        patient_gender: '',
        patient_age: '',
        location: '',
        preferred_start_date: '',
        message: '',
    });

    const hospitalNames = React.useMemo(() => {
        const dbHospitals = hospitals
            .filter((h) => h.type === 'hospital')
            .map((h) => (h.area ? `${h.name}, ${h.area}` : h.name));
        return dbHospitals.length >= 6 ? dbHospitals.slice(0, 12) : defaultHospitals;
    }, [hospitals]);

    function handleSelectService(title) {
        setData('service_needed', title);
        const target = document.getElementById('request');
        if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
        }
    }

    function handleSubmit(e) {
        e.preventDefault();
        post('/inquiries', {
            preserveScroll: true,
            onSuccess: () => {
                reset('name', 'phone', 'patient_age', 'patient_gender', 'location', 'preferred_start_date', 'message');
            },
        });
    }

    return (
        <div className="public-hearthside min-h-screen overflow-x-hidden pb-16 md:pb-0">
            <Head title="Karuthal Care | Home Nurse & Ambulance Service in Ernakulam" />

            {/* ANNOUNCEMENT BAR */}
            <div className="bg-[#176042] text-[#FCFBF7] text-[11px] sm:text-xs">
                <div className="hs-container min-h-[2.5rem] flex items-center justify-between gap-2 py-1.5">
                    <span className="inline-flex items-center gap-1.5 sm:gap-2 truncate font-medium">
                        <span
                            className="w-2 h-2 rounded-full bg-[#E6B45C] shrink-0"
                            style={{ boxShadow: '0 0 0 3px rgba(230, 180, 92, 0.25)' }}
                        />
                        <span className="truncate">Here for you, day and night</span>
                    </span>
                    <span className="hidden md:inline opacity-85 whitespace-nowrap">
                        Ernakulam &middot; Kalamassery Medical College &middot; All Kerala
                    </span>
                    <a href={telHref} className="inline-flex items-center gap-1 font-bold whitespace-nowrap shrink-0 hover:opacity-90">
                        <Phone className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> {formattedPhone}
                    </a>
                </div>
            </div>

            {/* SITE HEADER */}
            <header
                className="sticky top-0 z-50 bg-[#FCFBF7]/95 backdrop-blur-md border-b border-[#D9E6DD] shadow-sm"
                style={{ backgroundColor: 'rgba(252, 251, 247, 0.97)' }}
            >
                <div className="hs-container min-h-[4.3rem] sm:min-h-[5.1rem] flex items-center justify-between gap-2 sm:gap-4">
                    <Link href="/" className="inline-flex items-center gap-2.5 sm:gap-3 min-w-0" aria-label="Karuthal Care home">
                        <span className="w-9 h-9 sm:w-10 sm:h-10 grid place-items-center rounded-lg bg-[#176042] text-[#FCFBF7] shrink-0">
                            <HeartHandshake className="w-4 h-4 sm:w-5 sm:h-5" />
                        </span>
                        <span className="grid gap-0.5 min-w-0">
                            <span className="font-serif-hs text-base sm:text-xl leading-tight font-bold text-[#182C23] truncate">
                                Karuthal Care
                            </span>
                            <span className="text-[10px] sm:text-[11px] font-semibold text-[#4D6659] truncate">
                                Home Nurse &amp; Ambulance
                            </span>
                        </span>
                    </Link>

                    <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#182C23]/80" aria-label="Main navigation">
                        <a href="#services" className="hover:text-[#176042] transition-colors">Our care</a>
                        <a href="#why-karuthal" className="hover:text-[#176042] transition-colors">Why Karuthal</a>
                        <a href="#hospitals" className="hover:text-[#176042] transition-colors">Hospitals</a>
                        <a href="#contact" className="hover:text-[#176042] transition-colors">Contact</a>
                    </nav>

                    <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                        <Link
                            href="/login"
                            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-md border border-[#D9E6DD] bg-white text-xs font-semibold text-[#4D6659] hover:text-[#176042] hover:border-[#176042]/40 transition-colors"
                            title="Admin Portal Login"
                        >
                            <Lock className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Admin</span>
                        </Link>
                        <a
                            href="#request"
                            className="inline-flex items-center gap-1.5 h-9 sm:h-10 px-3 sm:px-4 rounded-md bg-[#176042] hover:bg-[#114B33] text-[#FCFBF7] text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors"
                        >
                            <span>Book care</span> <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </a>
                    </div>
                </div>
            </header>

            {/* HERO SECTION */}
            <section className="overflow-hidden">
                <div className="hs-container grid grid-cols-1 lg:grid-cols-12 items-center gap-7 sm:gap-10 lg:gap-14 py-7 sm:py-12 lg:py-20">
                    <div className="lg:col-span-6 space-y-4 sm:space-y-5">
                        <p className="flex items-center gap-2.5 text-[11px] font-bold tracking-[0.08em] uppercase text-[#176042]">
                            <span className="w-6 h-px bg-[#4A3112] shrink-0" />
                            Care that feels close to home
                        </p>

                        <h1 className="font-serif-hs text-[2.15rem] sm:text-5xl lg:text-[4rem] font-semibold leading-[1.12] text-[#182C23]">
                            Good care changes <em className="italic font-medium text-[#176042]">everything.</em>
                        </h1>

                        <p className="text-[15px] sm:text-lg text-[#4D6659] max-w-lg leading-relaxed">
                            When someone you love needs support, we bring a steady, caring hand to your home or hospital bedside.
                        </p>

                        <p className="font-ml text-[15px] sm:text-base text-[#176042] font-semibold max-w-lg" lang="ml">
                            സ്നേഹത്തോടെയും കരുതലോടെയും, നിങ്ങളുടെ പ്രിയപ്പെട്ടവർക്കൊപ്പം.
                        </p>

                        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-5 pt-1">
                            <a
                                href={telHref}
                                className="inline-flex items-center justify-center gap-2.5 h-11 sm:h-12 px-5 rounded-md bg-[#176042] hover:bg-[#114B33] text-[#FCFBF7] text-sm font-semibold whitespace-nowrap transition-colors w-full sm:w-auto"
                            >
                                <Phone className="w-4 h-4" /> Talk to our care team
                            </a>
                            <a
                                href="#request"
                                className="inline-flex items-center justify-center sm:justify-start gap-1.5 h-11 sm:h-auto px-4 sm:px-0 rounded-md border border-[#D9E6DD] bg-white sm:border-0 sm:bg-transparent text-sm font-bold text-[#182C23] hover:text-[#176042] transition-colors w-full sm:w-auto"
                            >
                                Request a call back <ArrowDownRight className="w-4 h-4 text-[#176042]" />
                            </a>
                        </div>

                        <div className="flex items-center gap-3 pt-1 sm:pt-2">
                            <span className="w-10 h-10 rounded-full bg-[#E5F2EA] text-[#176042] grid place-items-center shrink-0">
                                <ShieldCheck className="w-5 h-5" />
                            </span>
                            <div className="text-xs leading-snug">
                                <strong className="block text-sm text-[#182C23]">Verified, caring staff</strong>
                                <span className="text-[#4D6659]">Locally coordinated, whenever you need us.</span>
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-6 relative sm:pb-4 sm:pl-4">
                        <div className="hidden sm:block absolute inset-0 top-5 left-6 bg-[#E5F2EA] rounded-lg -z-10" />
                        <div className="relative rounded-lg overflow-hidden border border-[#D9E6DD]" style={{ boxShadow: 'var(--hs-shadow)' }}>
                            <img
                                src={heroSrc}
                                onError={() => setHeroSrc('/images/karuthal-care-banner.jpg')}
                                alt="A home nurse offering gentle support to an elderly woman in her home"
                                className="w-full aspect-[1.27/1] object-cover object-center block"
                            />
                            {/* Floating Malayalam pill on sm+ screens only (zero overlap on mobile) */}
                            <span
                                className="hidden sm:inline-block font-ml absolute top-4 right-4 px-3.5 py-1.5 rounded bg-[#FCFBF7] text-[#176042] text-sm font-semibold shadow-sm border border-[#D9E6DD]"
                                lang="ml"
                            >
                                ആശ്വാസം പകരുന്ന കൈകൾ
                            </span>
                        </div>

                        {/* Floating 24/7 card on sm+ screens only */}
                        <div
                            className="hidden sm:flex absolute left-0 bottom-8 items-center gap-3 max-w-[15.5rem] px-4 py-3 border border-[#D9E6DD] rounded-md bg-white"
                            style={{ boxShadow: 'var(--hs-shadow)' }}
                        >
                            <span className="w-9 h-9 rounded-full bg-[#F7E8DE] text-[#6E3921] grid place-items-center shrink-0">
                                <Clock3 className="w-4 h-4" />
                            </span>
                            <div className="text-xs leading-snug">
                                <strong className="block text-[#182C23]">Here, 24/7</strong>
                                <small className="text-[#4D6659] text-[11px]">Care and support around the clock</small>
                            </div>
                        </div>

                        {/* Clean stacked mobile card below photo */}
                        <div className="sm:hidden mt-3 rounded-md border border-[#D9E6DD] bg-white p-3.5 shadow-sm space-y-2.5">
                            <div className="flex items-center gap-3">
                                <span className="w-9 h-9 rounded-full bg-[#F7E8DE] text-[#6E3921] grid place-items-center shrink-0">
                                    <Clock3 className="w-4 h-4" />
                                </span>
                                <div className="text-xs leading-snug">
                                    <strong className="block text-sm text-[#182C23]">Here, 24/7</strong>
                                    <span className="text-[#4D6659] text-xs">Care and support around the clock</span>
                                </div>
                            </div>
                            <div className="pt-2 border-t border-[#D9E6DD]/70">
                                <span className="font-ml block text-center text-xs font-semibold text-[#176042] bg-[#E5F2EA] px-3 py-1.5 rounded" lang="ml">
                                    ആശ്വാസം പകരുന്ന കൈകൾ
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* PROOF STRIP */}
            <section className="border-y border-[#D9E6DD] bg-white" aria-label="Care at a glance">
                <div className="hs-container grid grid-cols-3 lg:grid-cols-4 items-center py-4 lg:py-0 lg:min-h-[6.2rem]">
                    <div className="text-center sm:text-left px-2 sm:px-6 lg:pl-0 border-r border-[#D9E6DD]">
                        <span className="font-serif-hs text-base sm:text-2xl font-bold text-[#176042] block">24/7</span>
                        <span className="text-[11px] sm:text-xs text-[#4D6659] leading-tight block mt-0.5">Day &amp; night care</span>
                    </div>
                    <div className="text-center sm:text-left px-2 sm:px-6 border-r border-[#D9E6DD]">
                        <span className="font-serif-hs text-base sm:text-2xl font-bold text-[#176042] block">12 / 24h</span>
                        <span className="text-[11px] sm:text-xs text-[#4D6659] leading-tight block mt-0.5">Flexible duty shifts</span>
                    </div>
                    <div className="text-center sm:text-left px-2 sm:px-6 lg:border-r border-[#D9E6DD]">
                        <span className="font-serif-hs text-base sm:text-2xl font-bold text-[#176042] block">Ernakulam</span>
                        <span className="text-[11px] sm:text-xs text-[#4D6659] leading-tight block mt-0.5">All-Kerala reach</span>
                    </div>
                    <div className="hidden lg:flex justify-end pl-6">
                        <a href="#services" className="inline-flex items-center gap-2 text-xs font-bold text-[#182C23] hover:text-[#176042]">
                            Explore our care <ArrowRight className="w-4 h-4 text-[#176042]" />
                        </a>
                    </div>
                </div>
            </section>

            {/* SERVICES SECTION */}
            <section id="services" className="py-12 sm:py-16 lg:py-24 bg-[var(--hs-bg)]">
                <div className="hs-container">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 mb-8 sm:mb-10">
                        <div>
                            <p className="flex items-center gap-2.5 text-[11px] font-bold tracking-[0.08em] uppercase text-[var(--hs-primary)] mb-2.5 sm:mb-3">
                                <span className="w-6 h-px bg-[var(--hs-warmth-fg)]" />
                                A little help, a lot of heart
                            </p>
                            <h2 className="font-serif-hs text-[1.85rem] sm:text-4xl lg:text-[2.65rem] font-semibold leading-tight text-[var(--hs-fg)]">
                                Care for every chapter.
                            </h2>
                        </div>
                        <div className="max-w-md space-y-2">
                            <p className="text-sm sm:text-base text-[var(--hs-muted-fg)] leading-relaxed">
                                From hospital bedside to the comfort of home, our team helps your family feel supported.
                            </p>
                            <p className="font-ml text-[15px] text-[#176042] font-semibold" lang="ml">
                                വീട്ടിലും ആശുപത്രിയിലും, കരുതലോടെ ഞങ്ങൾ നിങ്ങളോടൊപ്പം.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {services.map(({ title, titleMl, label, description, icon: Icon }) => (
                            <article
                                key={title}
                                className="flex flex-col sm:min-h-[17.5rem] p-5 sm:p-6 border border-[#D9E6DD] rounded-md bg-white hover:border-[#176042]/40 hover:-translate-y-0.5 transition-all"
                                style={{ boxShadow: '0 6px 24px -18px rgba(24, 44, 35, 0.25)' }}
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-md bg-[var(--hs-care-soft)] text-[var(--hs-primary)] grid place-items-center shrink-0">
                                        <Icon className="w-5 h-5" />
                                    </span>
                                    <span className="px-2.5 py-1 rounded-full bg-[var(--hs-muted)] text-[var(--hs-muted-fg)] text-[11px] font-bold">
                                        {label}
                                    </span>
                                </div>
                                <h3 className="font-serif-hs text-lg sm:text-xl font-semibold text-[var(--hs-fg)] mt-4">
                                    {title}
                                </h3>
                                <p className="font-ml text-xs sm:text-[13px] font-semibold text-[#176042] mt-1 mb-2" lang="ml">
                                    {titleMl}
                                </p>
                                <p className="text-xs sm:text-sm text-[var(--hs-muted-fg)] leading-relaxed">
                                    {description}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => handleSelectService(title)}
                                    className="mt-auto pt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--hs-primary)] hover:underline text-left group"
                                >
                                    Ask about this service{' '}
                                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                                </button>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* WHY KARUTHAL SECTION */}
            <section id="why-karuthal" className="py-12 sm:py-16 lg:py-24 bg-[var(--hs-primary)] text-[var(--hs-primary-fg)]">
                <div className="hs-container grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-center">
                    <div className="lg:col-span-5 space-y-4 sm:space-y-5">
                        <p className="flex items-center gap-2.5 text-[11px] font-bold tracking-[0.08em] uppercase text-[var(--hs-primary-fg)]">
                            <span className="w-6 h-px bg-[var(--hs-warmth)]" />
                            A promise to your family
                        </p>
                        <h2 className="font-serif-hs text-[1.85rem] sm:text-5xl font-semibold leading-[1.15]">
                            Care is personal.
                            <br />
                            <em className="italic font-medium text-[var(--hs-warmth)]">So are we.</em>
                        </h2>
                        <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-md">
                            We started near Kalamassery Medical College with one simple belief: every family deserves care they can trust.
                        </p>
                        <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 pt-2 pb-1.5 border-b border-white/40 text-sm font-bold hover:border-[var(--hs-warmth)] transition-colors"
                        >
                            Speak with our coordinator <ArrowRight className="w-4 h-4 text-[var(--hs-warmth)]" />
                        </a>
                    </div>

                    <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
                        {[
                            {
                                icon: ShieldCheck,
                                title: 'People you can trust',
                                desc: 'Staff are ID and background verified, with care guided by dignity and respect.',
                            },
                            {
                                icon: Clock3,
                                title: 'Care on your schedule',
                                desc: 'Choose 12-hour or 24-hour support, hospital stays, or monthly home-care packages.',
                            },
                            {
                                icon: HeartHandshake,
                                title: 'Support that stays close',
                                desc: 'Our local coordinator is available around the clock, with replacement support when needed.',
                            },
                            {
                                icon: MapPin,
                                title: 'Rooted in Ernakulam',
                                desc: 'Based near Kalamassery Medical College and serving families across Kerala.',
                            },
                        ].map(({ icon: Icon, title, desc }) => (
                            <div key={title} className="flex items-start gap-3.5">
                                <span className="w-10 h-10 rounded-md border border-white/25 text-[var(--hs-warmth)] grid place-items-center shrink-0">
                                    <Icon className="w-5 h-5" />
                                </span>
                                <div>
                                    <h3 className="text-sm font-bold text-white mb-1">{title}</h3>
                                    <p className="text-xs text-white/75 leading-relaxed">{desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* HOSPITALS SECTION */}
            <section id="hospitals" className="py-12 sm:py-16 lg:py-24 bg-[var(--hs-secondary)]">
                <div className="hs-container grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 items-start">
                    <div className="lg:col-span-5 space-y-3.5 sm:space-y-4">
                        <p className="flex items-center gap-2.5 text-[11px] font-bold tracking-[0.08em] uppercase text-[var(--hs-primary)]">
                            <span className="w-6 h-px bg-[var(--hs-warmth-fg)]" />
                            Close to the care you need
                        </p>
                        <h2 className="font-serif-hs text-[1.85rem] sm:text-4xl font-semibold leading-tight text-[var(--hs-fg)]">
                            By your side at the hospital.
                        </h2>
                        <p className="text-sm sm:text-base text-[var(--hs-muted-fg)] leading-relaxed">
                            Our bystanders and nurses support families at leading hospitals in Ernakulam and nearby districts.
                        </p>

                        <div className="flex items-start gap-3 pt-4 mt-4 sm:pt-5 sm:mt-5 border-t border-[var(--hs-border)]">
                            <MapPin className="w-5 h-5 text-[var(--hs-primary)] shrink-0 mt-0.5" />
                            <div className="text-xs leading-snug">
                                <strong className="block text-sm text-[var(--hs-fg)]">Our local office</strong>
                                <span className="text-[var(--hs-muted-fg)]">{contactLocation}</span>
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-7 p-4 sm:p-6 rounded-md border border-[var(--hs-border)] bg-[var(--hs-bg)]">
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3.5">
                            {hospitalNames.map((hospital) => (
                                <li key={hospital} className="flex items-start gap-2 text-xs sm:text-sm text-[var(--hs-fg)]">
                                    <Check className="w-4 h-4 text-[var(--hs-primary)] shrink-0 mt-0.5" />
                                    <span>{hospital}</span>
                                </li>
                            ))}
                        </ul>
                        <p className="mt-4 sm:mt-5 pt-3.5 sm:pt-4 border-t border-[var(--hs-border)] text-xs text-[var(--hs-muted-fg)] leading-relaxed">
                            Monthly home-care packages also available in Aluva, Kakkanad, Edappally, Vyttila, Pookattupady, North Paravoor and Kolenchery.
                        </p>
                    </div>
                </div>
            </section>

            {/* CARE REQUEST FORM SECTION */}
            <section id="request" className="py-12 sm:py-16 lg:py-24 bg-[var(--hs-bg)]">
                <div className="hs-container grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-start">
                    <div id="contact" className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
                        <p className="flex items-center gap-2.5 text-[11px] font-bold tracking-[0.08em] uppercase text-[var(--hs-primary)]">
                            <span className="w-6 h-px bg-[var(--hs-warmth-fg)]" />
                            Let&apos;s find the right care
                        </p>
                        <h2 className="font-serif-hs text-[1.85rem] sm:text-4xl font-semibold leading-tight text-[var(--hs-fg)]">
                            Tell us what your family needs.
                        </h2>
                        <p className="text-sm sm:text-base text-[var(--hs-muted-fg)] leading-relaxed">
                            Share a few details and our coordinator will help you find the right support. For urgent help, call us directly.
                        </p>
                        <p className="font-ml text-[15px] text-[#176042] font-semibold" lang="ml">
                            നിങ്ങളുടെ കുടുംബത്തിന് അനുയോജ്യമായ പരിചരണം കണ്ടെത്താൻ ഞങ്ങൾ സഹായിക്കും.
                        </p>

                        <div className="grid grid-cols-1 gap-2.5 pt-2 sm:space-y-3">
                            <a
                                href={telHref}
                                className="flex items-center gap-3.5 p-3 rounded-md border border-[#D9E6DD] bg-white sm:border-0 sm:bg-transparent sm:p-0 group"
                            >
                                <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-md bg-[var(--hs-care-soft)] text-[var(--hs-primary)] grid place-items-center shrink-0">
                                    <Phone className="w-5 h-5" />
                                </span>
                                <div>
                                    <small className="block text-xs text-[var(--hs-muted-fg)]">Need help now? Call our team</small>
                                    <strong className="text-base font-bold text-[var(--hs-fg)] group-hover:text-[var(--hs-primary)]">
                                        +91 {formattedPhone}
                                    </strong>
                                </div>
                            </a>

                            <a
                                href={whatsappHref}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-3.5 p-3 rounded-md border border-[#D9E6DD] bg-white sm:border-0 sm:bg-transparent sm:p-0 text-xs sm:text-sm font-bold text-[var(--hs-primary)] hover:underline"
                            >
                                <span className="w-10 h-10 sm:hidden rounded-md bg-[#E5F2EA] text-[#176042] grid place-items-center shrink-0">
                                    <MessageCircle className="w-5 h-5" />
                                </span>
                                <MessageCircle className="hidden sm:inline w-4 h-4 shrink-0" />
                                <span>Message us on WhatsApp</span>
                            </a>
                        </div>
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        className="lg:col-span-7 p-4 sm:p-8 border border-[var(--hs-border)] rounded-md bg-[var(--hs-card)] space-y-5"
                        style={{ boxShadow: 'var(--hs-shadow)' }}
                    >
                        <div>
                            <h3 className="font-serif-hs text-2xl font-bold text-[var(--hs-fg)]">Care request</h3>
                            <p className="text-xs text-[var(--hs-muted-fg)] mt-1">We&apos;ll get back to you as soon as we can.</p>
                        </div>

                        {recentlySuccessful && (
                            <div className="p-4 rounded-md bg-[#E5F2EA] border border-[#176042]/30 text-[#176042] text-xs sm:text-sm font-semibold flex items-start gap-2.5">
                                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                                <div>
                                    <p>Thank you! Your care request has been saved and sent to our office coordinator.</p>
                                    <a
                                        href={`${whatsappHref}?text=${encodeURIComponent('Hello Karuthal Care, I just submitted a care request on the website.')}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 underline mt-1 text-xs"
                                    >
                                        Also ping us on WhatsApp &rarr;
                                    </a>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <label className="grid gap-1.5">
                                <span className="text-xs font-bold text-[var(--hs-fg)]">
                                    Your name <b className="text-[var(--hs-accent-fg)]">*</b>
                                </span>
                                <input
                                    type="text"
                                    required
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="Name of contact person"
                                    className="h-11 px-3 rounded border border-[var(--hs-border)] bg-[var(--hs-bg)] text-base sm:text-sm text-[var(--hs-fg)] focus:outline-none focus:border-[var(--hs-primary)]"
                                />
                                {errors.name && <span className="text-xs text-rose-600">{errors.name}</span>}
                            </label>

                            <label className="grid gap-1.5">
                                <span className="text-xs font-bold text-[var(--hs-fg)]">
                                    Phone number <b className="text-[var(--hs-accent-fg)]">*</b>
                                </span>
                                <input
                                    type="tel"
                                    required
                                    value={data.phone}
                                    onChange={(e) => setData('phone', e.target.value)}
                                    placeholder="Your contact number"
                                    className="h-11 px-3 rounded border border-[var(--hs-border)] bg-[var(--hs-bg)] text-base sm:text-sm text-[var(--hs-fg)] focus:outline-none focus:border-[var(--hs-primary)]"
                                />
                                {errors.phone && <span className="text-xs text-rose-600">{errors.phone}</span>}
                            </label>

                            <label className="grid gap-1.5">
                                <span className="text-xs font-bold text-[var(--hs-fg)]">
                                    Service needed <b className="text-[var(--hs-accent-fg)]">*</b>
                                </span>
                                <select
                                    required
                                    value={data.service_needed}
                                    onChange={(e) => setData('service_needed', e.target.value)}
                                    className="h-11 px-3 rounded border border-[var(--hs-border)] bg-[var(--hs-bg)] text-base sm:text-sm text-[var(--hs-fg)] focus:outline-none focus:border-[var(--hs-primary)]"
                                >
                                    {services.map((s) => (
                                        <option key={s.title} value={s.title}>{s.title}</option>
                                    ))}
                                </select>
                            </label>

                            <label className="grid gap-1.5">
                                <span className="text-xs font-bold text-[var(--hs-fg)]">
                                    Location or hospital <b className="text-[var(--hs-accent-fg)]">*</b>
                                </span>
                                <input
                                    type="text"
                                    required
                                    value={data.location}
                                    onChange={(e) => setData('location', e.target.value)}
                                    placeholder="e.g. Kalamassery, Vyttila"
                                    className="h-11 px-3 rounded border border-[var(--hs-border)] bg-[var(--hs-bg)] text-base sm:text-sm text-[var(--hs-fg)] focus:outline-none focus:border-[var(--hs-primary)]"
                                />
                                {errors.location && <span className="text-xs text-rose-600">{errors.location}</span>}
                            </label>

                            <label className="grid gap-1.5">
                                <span className="text-xs font-bold text-[var(--hs-fg)]">Patient age</span>
                                <input
                                    type="number"
                                    min="0"
                                    max="120"
                                    value={data.patient_age}
                                    onChange={(e) => setData('patient_age', e.target.value)}
                                    placeholder="Age in years"
                                    className="h-11 px-3 rounded border border-[var(--hs-border)] bg-[var(--hs-bg)] text-base sm:text-sm text-[var(--hs-fg)] focus:outline-none focus:border-[var(--hs-primary)]"
                                />
                            </label>

                            <label className="grid gap-1.5">
                                <span className="text-xs font-bold text-[var(--hs-fg)]">Patient gender</span>
                                <select
                                    value={data.patient_gender}
                                    onChange={(e) => setData('patient_gender', e.target.value)}
                                    className="h-11 px-3 rounded border border-[var(--hs-border)] bg-[var(--hs-bg)] text-base sm:text-sm text-[var(--hs-fg)] focus:outline-none focus:border-[var(--hs-primary)]"
                                >
                                    <option value="">Choose if helpful</option>
                                    <option value="female">Female</option>
                                    <option value="male">Male</option>
                                    <option value="other">Other</option>
                                </select>
                            </label>

                            <label className="grid gap-1.5 sm:col-span-2">
                                <span className="text-xs font-bold text-[var(--hs-fg)]">Anything we should know?</span>
                                <textarea
                                    rows={3}
                                    value={data.message}
                                    onChange={(e) => setData('message', e.target.value)}
                                    placeholder="Share any care needs or timing details"
                                    className="p-3 rounded border border-[var(--hs-border)] bg-[var(--hs-bg)] text-base sm:text-sm text-[var(--hs-fg)] focus:outline-none focus:border-[var(--hs-primary)]"
                                />
                            </label>
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full h-12 rounded bg-[var(--hs-primary)] hover:bg-[var(--hs-primary-hover)] text-[var(--hs-primary-fg)] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                        >
                            {processing ? 'Sending request...' : 'Send care request'} <ArrowRight className="w-4 h-4" />
                        </button>

                        <p className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--hs-muted-fg)] text-center">
                            <ShieldCheck className="w-3.5 h-3.5 text-[var(--hs-primary)]" />
                            Your request goes directly to our Ernakulam care coordination team.
                        </p>
                    </form>
                </div>
            </section>

            {/* FOOTER */}
            <footer className="bg-[var(--hs-fg)] text-[var(--hs-bg)] pt-10 pb-24 md:pb-8">
                <div className="hs-container">
                    <div className="grid grid-cols-1 md:grid-cols-3 items-start md:items-center gap-6 pb-8">
                        <Link href="/" className="inline-flex items-center gap-3">
                            <span className="w-10 h-10 grid place-items-center rounded-lg bg-[var(--hs-primary)] text-[var(--hs-primary-fg)] shrink-0">
                                <HeartHandshake className="w-5 h-5" />
                            </span>
                            <span className="grid gap-0.5">
                                <span className="font-serif-hs text-lg font-bold">Karuthal Care</span>
                                <span className="text-[11px] text-white/65">Home Nurse &amp; Ambulance Service</span>
                            </span>
                        </Link>

                        <p className="text-xs text-white/75 leading-relaxed max-w-sm">
                            Trusted care, delivered with dignity. Based near Kalamassery Medical College, Ernakulam.
                        </p>

                        <div className="flex flex-col items-start md:items-end gap-2.5 text-xs font-semibold">
                            <a href={telHref} className="inline-flex items-center gap-2 hover:text-[var(--hs-warmth)]">
                                <Phone className="w-4 h-4 text-[var(--hs-warmth)] shrink-0" /> +91 {formattedPhone}
                            </a>
                            <a href={whatsappHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-[var(--hs-warmth)]">
                                <MessageCircle className="w-4 h-4 text-[var(--hs-warmth)] shrink-0" /> WhatsApp support
                            </a>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-white/60">
                        <span>&copy; {new Date().getFullYear()} Karuthal Care. All rights reserved.</span>
                        <div className="flex items-center gap-4">
                            <span>Here for you, day and night.</span>
                            <Link href="/login" className="underline hover:text-white">Admin Login</Link>
                        </div>
                    </div>
                </div>
            </footer>

            {/* MOBILE STICKY CONTACT BAR */}
            <div
                className="fixed inset-x-0 bottom-0 z-40 md:hidden grid grid-cols-2 gap-2.5 p-2.5 border-t border-[#D9E6DD] bg-[#FCFBF7]/95 backdrop-blur-md"
                style={{ backgroundColor: 'rgba(252, 251, 247, 0.97)' }}
            >
                <a
                    href={telHref}
                    className="h-11 rounded border border-[var(--hs-border)] bg-[var(--hs-card)] text-[var(--hs-fg)] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                    <Phone className="w-4 h-4 text-[var(--hs-primary)]" /> Call now
                </a>
                <a
                    href="#request"
                    className="h-11 rounded bg-[var(--hs-primary)] text-[var(--hs-primary-fg)] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                    Request care <ArrowRight className="w-4 h-4" />
                </a>
            </div>
        </div>
    );
}
