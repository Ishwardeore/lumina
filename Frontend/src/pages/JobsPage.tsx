import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BriefcaseBusiness, LayoutDashboard, Loader2, Search, SlidersHorizontal, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { Logo } from '../components/Logo';
import UserProfileMenu from '../components/ui/UserProfileMenu';
import JobPostingCard from '../components/jobs/JobPostingCard';
import JobCardSkeleton from '../components/jobs/JobCardSkeleton';
import ApplyJobModal from '../components/jobs/ApplyJobModal';
import { authService } from '../services/authService';
import { jobService } from '../services/jobService';
import { JobPosting } from '../types';

const filterButtonBase = 'rounded-xl border px-3 py-2 text-sm font-bold transition';

const JobsPage: React.FC = () => {
    const navigate = useNavigate();
    const [jobs, setJobs] = React.useState<JobPosting[]>([]);
    const [loading, setLoading] = React.useState(true);
    const [searchQuery, setSearchQuery] = React.useState('');
    const [workType, setWorkType] = React.useState('all');
    const [experienceLevel, setExperienceLevel] = React.useState('all');
    const [locationFilter, setLocationFilter] = React.useState('all');
    const [selectedJob, setSelectedJob] = React.useState<JobPosting | null>(null);
    const [appliedJobIds, setAppliedJobIds] = React.useState<Set<string>>(new Set());

    const user = React.useMemo(() => ({
        name: authService.getUserName() || 'Lumina user',
        email: authService.getUserEmail() || 'Signed in'
    }), []);

    React.useEffect(() => {
        document.title = 'Lumina Jobs';

        const loadJobs = async () => {
            setLoading(true);
            try {
                const [jobList, applications] = await Promise.all([
                    jobService.getJobs(),
                    jobService.getMyApplications().catch(() => [])
                ]);

                setJobs(jobList);
                setAppliedJobIds(new Set(applications.map(application => String(application.jobId))));
            } catch (error) {
                console.error('Failed to load jobs:', error);
                toast.error('Could not load jobs right now.');
            } finally {
                setLoading(false);
            }
        };

        loadJobs();
    }, []);

    const locations = React.useMemo(() => {
        const uniqueLocations = [...new Set(jobs.map(job => job.location).filter(Boolean) as string[])];
        return uniqueLocations.sort((a, b) => a.localeCompare(b));
    }, [jobs]);

    const filteredJobs = React.useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        return jobs.filter(job => {
            const searchableText = [
                job.title,
                job.companyName,
                job.location,
                job.salary,
                job.experience,
                ...job.skills
            ].filter(Boolean).join(' ').toLowerCase();

            if (query && !searchableText.includes(query)) return false;
            if (workType !== 'all' && job.workType !== workType) return false;
            if (experienceLevel !== 'all' && job.experienceLevel !== experienceLevel) return false;
            if (locationFilter !== 'all' && job.location !== locationFilter) return false;

            return true;
        });
    }, [jobs, searchQuery, workType, experienceLevel, locationFilter]);

    const hasActiveFilters = searchQuery || workType !== 'all' || experienceLevel !== 'all' || locationFilter !== 'all';

    const clearFilters = () => {
        setSearchQuery('');
        setWorkType('all');
        setExperienceLevel('all');
        setLocationFilter('all');
    };

    return (
        <div className="min-h-screen bg-[#050712] text-white selection:bg-blue-400/30">
            <div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.16),transparent_34%),radial-gradient(circle_at_80%_10%,rgba(217,70,239,0.12),transparent_30%),linear-gradient(180deg,#050712_0%,#080a16_44%,#030409_100%)]" />

            <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/70 backdrop-blur-xl">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <button
                        type="button"
                        onClick={() => navigate('/dashboard')}
                        className="flex items-center gap-3"
                    >
                        <Logo size={32} />
                        <div className="hidden text-left sm:block">
                            <p className="text-base font-black tracking-tight text-white">Lumina Jobs</p>
                            <p className="text-xs font-medium text-slate-400">Application-ready roles</p>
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
                <section className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-end">
                    <div>
                        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-cyan-100">
                            <BriefcaseBusiness size={14} />
                            Open roles
                        </div>
                        <h1 className="mt-5 max-w-3xl text-4xl font-black tracking-tight text-white sm:text-5xl">
                            Browse roles and apply straight into your tracker.
                        </h1>
                        <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
                            Every successful application lands in Applied Jobs with the resume and links you used.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur-xl">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-3xl font-black text-white">{loading ? '-' : filteredJobs.length}</p>
                                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Matching roles</p>
                            </div>
                            <div className="rounded-2xl bg-gradient-to-br from-blue-400/20 to-fuchsia-400/20 p-3 text-blue-100">
                                <SlidersHorizontal size={22} />
                            </div>
                        </div>
                    </div>
                </section>

                <section className="mt-8 rounded-2xl border border-white/10 bg-white/[0.055] p-3 backdrop-blur-xl">
                    <div className="grid gap-3 lg:grid-cols-[1fr_190px_190px_220px_auto]">
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                            <input
                                value={searchQuery}
                                onChange={(event) => setSearchQuery(event.target.value)}
                                placeholder="Search title, company, skill, location"
                                className="h-12 w-full rounded-xl border border-white/10 bg-slate-950/70 pl-10 pr-4 text-sm font-semibold text-white outline-none transition placeholder:text-slate-600 focus:border-blue-300"
                            />
                        </div>

                        <select
                            value={workType}
                            onChange={(event) => setWorkType(event.target.value)}
                            className="h-12 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-sm font-semibold text-white outline-none focus:border-blue-300"
                        >
                            <option value="all">All work types</option>
                            <option value="Remote">Remote</option>
                            <option value="Hybrid">Hybrid</option>
                            <option value="On-site">On-site</option>
                        </select>

                        <select
                            value={experienceLevel}
                            onChange={(event) => setExperienceLevel(event.target.value)}
                            className="h-12 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-sm font-semibold text-white outline-none focus:border-blue-300"
                        >
                            <option value="all">All experience</option>
                            <option value="Entry-Level">Entry-Level</option>
                            <option value="Mid-Level">Mid-Level</option>
                            <option value="Senior">Senior</option>
                        </select>

                        <select
                            value={locationFilter}
                            onChange={(event) => setLocationFilter(event.target.value)}
                            className="h-12 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-sm font-semibold text-white outline-none focus:border-blue-300"
                        >
                            <option value="all">All locations</option>
                            {locations.map(location => (
                                <option key={location} value={location}>{location}</option>
                            ))}
                        </select>

                        <button
                            type="button"
                            onClick={clearFilters}
                            disabled={!hasActiveFilters}
                            className={`${filterButtonBase} inline-flex h-12 items-center justify-center gap-2 border-white/10 bg-white/[0.06] text-slate-200 hover:bg-white/[0.10] disabled:cursor-not-allowed disabled:opacity-40`}
                        >
                            <X size={16} />
                            Clear
                        </button>
                    </div>
                </section>

                <section className="mt-8">
                    {loading ? (
                        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                            {Array.from({ length: 6 }).map((_, index) => (
                                <JobCardSkeleton key={index} />
                            ))}
                        </div>
                    ) : filteredJobs.length === 0 ? (
                        <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-10 text-center backdrop-blur-xl">
                            <Loader2 className="mx-auto mb-4 text-slate-500" size={32} />
                            <h2 className="text-xl font-bold text-white">No matching jobs</h2>
                            <p className="mt-2 text-sm text-slate-400">Try a different search or clear the filters.</p>
                        </div>
                    ) : (
                        <motion.div layout className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                            <AnimatePresence>
                                {filteredJobs.map(job => (
                                    <JobPostingCard
                                        key={job.id}
                                        job={job}
                                        applied={appliedJobIds.has(String(job.id))}
                                        onOpen={(item) => navigate(`/jobs/${item.id}`)}
                                        onApply={setSelectedJob}
                                    />
                                ))}
                            </AnimatePresence>
                        </motion.div>
                    )}
                </section>
            </main>

            <ApplyJobModal
                open={Boolean(selectedJob)}
                job={selectedJob}
                onClose={() => setSelectedJob(null)}
                onApplied={(result) => {
                    if (selectedJob) {
                        setAppliedJobIds(prev => new Set(prev).add(selectedJob.id));
                    }
                    if (result.trackerCard?.jobId) {
                        setAppliedJobIds(prev => new Set(prev).add(String(result.trackerCard.jobId)));
                    }
                }}
            />
        </div>
    );
};

export default JobsPage;
