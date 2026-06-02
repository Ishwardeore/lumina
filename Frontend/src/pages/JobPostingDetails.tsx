import React from 'react';
import { motion } from 'framer-motion';
import {
    ArrowLeft, BriefcaseBusiness, Building2, CheckCircle2, Clock3, FileCheck2,
    LayoutDashboard, Loader2, MapPin, ShieldCheck, WalletCards
} from 'lucide-react';
import { Skeleton } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';

import { Logo } from '../components/Logo';
import UserProfileMenu from '../components/ui/UserProfileMenu';
import ApplyJobModal from '../components/jobs/ApplyJobModal';
import { authService } from '../services/authService';
import { jobService } from '../services/jobService';
import { JobPosting } from '../types';

const getLogoFallback = (companyName: string) =>
    `https://ui-avatars.com/api/?name=${encodeURIComponent(companyName)}&background=111827&color=ffffff`;

const DetailSkeleton = () => (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-6">
            <Skeleton width="55%" height={42} sx={{ bgcolor: 'rgba(255,255,255,0.10)' }} />
            <Skeleton width="35%" height={24} sx={{ bgcolor: 'rgba(255,255,255,0.08)' }} />
            <div className="mt-8 space-y-4">
                {Array.from({ length: 8 }).map((_, index) => (
                    <Skeleton key={index} width={`${92 - index * 4}%`} height={22} sx={{ bgcolor: 'rgba(255,255,255,0.08)' }} />
                ))}
            </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-6">
            <Skeleton variant="rounded" width="100%" height={220} sx={{ bgcolor: 'rgba(255,255,255,0.08)', borderRadius: '16px' }} />
        </div>
    </div>
);

const JobPostingDetails: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [job, setJob] = React.useState<JobPosting | null>(null);
    const [loading, setLoading] = React.useState(true);
    const [applied, setApplied] = React.useState(false);
    const [applyOpen, setApplyOpen] = React.useState(false);

    const user = React.useMemo(() => ({
        name: authService.getUserName() || 'Lumina user',
        email: authService.getUserEmail() || 'Signed in'
    }), []);

    React.useEffect(() => {
        if (!id) return;

        const loadJob = async () => {
            setLoading(true);
            try {
                const [jobResult, appliedResult] = await Promise.all([
                    jobService.getJob(id),
                    jobService.checkAlreadyApplied(id).catch(() => ({ applied: false }))
                ]);
                setJob(jobResult);
                setApplied(appliedResult.applied);
                document.title = `${jobResult.title} at ${jobResult.companyName}`;
            } catch (error) {
                console.error('Failed to load job:', error);
                toast.error('Could not load this job.');
            } finally {
                setLoading(false);
            }
        };

        loadJob();
    }, [id]);

    const metaItems = job ? [
        { label: 'Salary package', value: job.salary || 'Not disclosed', icon: WalletCards, color: 'text-emerald-200' },
        { label: 'Experience', value: job.experience || job.experienceLevel || 'Flexible', icon: Clock3, color: 'text-blue-200' },
        { label: 'Location', value: job.location || 'Flexible', icon: MapPin, color: 'text-fuchsia-200' },
        { label: 'Work type', value: job.workType || 'Full-time', icon: BriefcaseBusiness, color: 'text-amber-200' }
    ] : [];

    return (
        <div className="min-h-screen bg-[#050712] text-white selection:bg-blue-400/30">
            <div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.16),transparent_34%),radial-gradient(circle_at_82%_0%,rgba(217,70,239,0.12),transparent_28%),linear-gradient(180deg,#050712_0%,#080a16_46%,#030409_100%)]" />

            <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/70 backdrop-blur-xl">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <button
                        type="button"
                        onClick={() => navigate('/jobs')}
                        className="flex items-center gap-3"
                    >
                        <Logo size={32} />
                        <div className="hidden text-left sm:block">
                            <p className="text-base font-black tracking-tight text-white">Lumina Jobs</p>
                            <p className="text-xs font-medium text-slate-400">Role details</p>
                        </div>
                    </button>

                    <div className="flex items-center gap-2 sm:gap-3">
                        <button
                            type="button"
                            onClick={() => navigate('/dashboard')}
                            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm font-bold text-slate-200 transition hover:bg-white/[0.10]"
                        >
                            <LayoutDashboard size={16} />
                            <span className="hidden sm:inline">Tracker</span>
                        </button>
                        <UserProfileMenu user={user} />
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <button
                    type="button"
                    onClick={() => navigate('/jobs')}
                    className="mb-6 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-sm font-bold text-slate-200 transition hover:bg-white/[0.10]"
                >
                    <ArrowLeft size={16} />
                    Back to Jobs
                </button>

                {loading ? (
                    <DetailSkeleton />
                ) : !job ? (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-10 text-center">
                        <Loader2 className="mx-auto mb-4 text-slate-500" size={32} />
                        <h1 className="text-2xl font-bold text-white">Job not found</h1>
                        <p className="mt-2 text-sm text-slate-400">This role may no longer be active.</p>
                    </div>
                ) : (
                    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
                        <motion.section
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="rounded-2xl border border-white/10 bg-white/[0.055] p-5 shadow-2xl shadow-black/20 backdrop-blur-xl sm:p-7"
                        >
                            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-slate-950/80">
                                    <img
                                        src={job.companyLogo || getLogoFallback(job.companyName)}
                                        alt={job.companyName}
                                        className="h-full w-full object-cover"
                                        onError={(event) => {
                                            event.currentTarget.src = getLogoFallback(job.companyName);
                                        }}
                                    />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap gap-2">
                                        <span className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1 text-xs font-bold text-cyan-100">
                                            {job.employmentType || 'Full-time'}
                                        </span>
                                        {applied ? (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/30 bg-emerald-300/10 px-3 py-1 text-xs font-bold text-emerald-100">
                                                <CheckCircle2 size={13} /> Applied
                                            </span>
                                        ) : null}
                                    </div>
                                    <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-5xl">{job.title}</h1>
                                    <p className="mt-3 text-lg font-semibold text-slate-300">{job.companyName}</p>
                                </div>
                            </div>

                            <div className="mt-8 grid gap-3 sm:grid-cols-2">
                                {metaItems.map(item => (
                                    <div key={item.label} className="rounded-2xl border border-white/10 bg-slate-950/45 p-4">
                                        <div className={`mb-3 inline-flex rounded-xl bg-white/[0.06] p-2 ${item.color}`}>
                                            <item.icon size={18} />
                                        </div>
                                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{item.label}</p>
                                        <p className="mt-1 text-sm font-bold text-white">{item.value}</p>
                                    </div>
                                ))}
                            </div>

                            <section className="mt-9">
                                <h2 className="text-xl font-black text-white">Full Description</h2>
                                <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-300">{job.description}</p>
                            </section>

                            <section className="mt-9">
                                <h2 className="text-xl font-black text-white">Responsibilities</h2>
                                <div className="mt-4 grid gap-3">
                                    {job.responsibilities.map(item => (
                                        <div key={item} className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.035] p-4">
                                            <ShieldCheck className="mt-0.5 shrink-0 text-blue-200" size={18} />
                                            <p className="text-sm leading-6 text-slate-300">{item}</p>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <section className="mt-9">
                                <h2 className="text-xl font-black text-white">Skills Required</h2>
                                <div className="mt-4 flex flex-wrap gap-2">
                                    {job.skills.map(skill => (
                                        <span key={skill} className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-sm font-bold text-slate-100">
                                            {skill}
                                        </span>
                                    ))}
                                </div>
                            </section>

                            <section className="mt-9">
                                <h2 className="text-xl font-black text-white">Requirements</h2>
                                <div className="mt-4 grid gap-3">
                                    {job.requirements.map(item => (
                                        <div key={item} className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.035] p-4">
                                            <FileCheck2 className="mt-0.5 shrink-0 text-emerald-200" size={18} />
                                            <p className="text-sm leading-6 text-slate-300">{item}</p>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        </motion.section>

                        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
                            <motion.div
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.05 }}
                                className="rounded-2xl border border-white/10 bg-white/[0.055] p-5 shadow-2xl shadow-black/20 backdrop-blur-xl"
                            >
                                <button
                                    type="button"
                                    onClick={applied ? () => navigate('/dashboard') : () => setApplyOpen(true)}
                                    className={`flex h-12 w-full items-center justify-center rounded-xl text-sm font-black transition ${
                                        applied
                                            ? 'border border-emerald-300/30 bg-emerald-300/10 text-emerald-100 hover:bg-emerald-300/15'
                                            : 'bg-gradient-to-r from-blue-500 to-fuchsia-500 text-white shadow-lg shadow-blue-950/40 hover:from-blue-400 hover:to-fuchsia-400'
                                    }`}
                                >
                                    {applied ? 'View Application Status' : 'Apply Now'}
                                </button>

                                <div className="mt-5 space-y-3 text-sm">
                                    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-slate-950/45 p-3">
                                        <Building2 size={18} className="text-cyan-200" />
                                        <span className="font-semibold text-slate-200">{job.companyName}</span>
                                    </div>
                                    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-slate-950/45 p-3">
                                        <Clock3 size={18} className="text-blue-200" />
                                        <span className="font-semibold text-slate-200">
                                            Posted {job.postedAt ? new Date(job.postedAt).toLocaleDateString() : 'recently'}
                                        </span>
                                    </div>
                                </div>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.1 }}
                                className="rounded-2xl border border-white/10 bg-white/[0.055] p-5 shadow-2xl shadow-black/20 backdrop-blur-xl"
                            >
                                <h2 className="text-lg font-black text-white">Company Overview</h2>
                                <p className="mt-3 text-sm leading-6 text-slate-300">
                                    {job.companyOverview || `${job.companyName} is hiring for focused builders who can move quickly and communicate clearly.`}
                                </p>
                            </motion.div>
                        </aside>
                    </div>
                )}
            </main>

            <ApplyJobModal
                open={applyOpen}
                job={job}
                onClose={() => setApplyOpen(false)}
                onApplied={() => setApplied(true)}
            />
        </div>
    );
};

export default JobPostingDetails;
