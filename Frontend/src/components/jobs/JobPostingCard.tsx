import React from 'react';
import { motion } from 'framer-motion';
import { Briefcase, CheckCircle2, Clock3, MapPin, Sparkles, WalletCards } from 'lucide-react';
import { JobPosting } from '../../types';

interface JobPostingCardProps {
    job: JobPosting;
    applied?: boolean;
    onOpen: (job: JobPosting) => void;
    onApply: (job: JobPosting) => void;
}

const getLogoFallback = (companyName: string) =>
    `https://ui-avatars.com/api/?name=${encodeURIComponent(companyName)}&background=111827&color=ffffff`;

const JobPostingCard: React.FC<JobPostingCardProps> = ({ job, applied = false, onOpen, onApply }) => {
    return (
        <motion.article
            layout
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            transition={{ duration: 0.25 }}
            onClick={() => onOpen(job)}
            className="group relative flex min-h-[360px] cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.055] p-5 shadow-2xl shadow-black/20 backdrop-blur-xl"
        >
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent" />
            <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-blue-500/10 blur-3xl" />

            <div className="relative flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-slate-950/80">
                        <img
                            src={job.companyLogo || getLogoFallback(job.companyName)}
                            alt={job.companyName}
                            className="h-full w-full object-cover"
                            loading="lazy"
                            onError={(event) => {
                                event.currentTarget.src = getLogoFallback(job.companyName);
                            }}
                        />
                    </div>
                    <div className="min-w-0">
                        <h3 className="line-clamp-2 text-lg font-bold text-white">{job.title}</h3>
                        <p className="mt-1 truncate text-sm font-medium text-slate-300">{job.companyName}</p>
                    </div>
                </div>

                {applied ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-xs font-semibold text-emerald-200">
                        <CheckCircle2 size={13} />
                        Applied
                    </span>
                ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-2.5 py-1 text-xs font-semibold text-cyan-100">
                        <Sparkles size={13} />
                        New
                    </span>
                )}
            </div>

            <div className="relative mt-5 grid gap-2 text-sm text-slate-300">
                <div className="flex items-center gap-2">
                    <WalletCards size={16} className="text-emerald-300" />
                    <span>{job.salary || 'Salary not disclosed'}</span>
                </div>
                <div className="flex items-center gap-2">
                    <Clock3 size={16} className="text-blue-300" />
                    <span>{job.experience || job.experienceLevel || 'Experience flexible'}</span>
                </div>
                <div className="flex items-center gap-2">
                    <MapPin size={16} className="text-fuchsia-300" />
                    <span>{job.location || 'Location flexible'}</span>
                </div>
                <div className="flex items-center gap-2">
                    <Briefcase size={16} className="text-amber-200" />
                    <span>{[job.workType, job.employmentType].filter(Boolean).join(' / ') || 'Full-time'}</span>
                </div>
            </div>

            <p className="relative mt-5 line-clamp-3 text-sm leading-6 text-slate-400">
                {job.description}
            </p>

            <div className="relative mt-5 flex flex-wrap gap-2">
                {job.skills.slice(0, 5).map(skill => (
                    <span
                        key={skill}
                        className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-xs font-semibold text-slate-200"
                    >
                        {skill}
                    </span>
                ))}
            </div>

            <div className="relative mt-auto pt-6">
                <button
                    type="button"
                    onClick={(event) => {
                        event.stopPropagation();
                        applied ? onOpen(job) : onApply(job);
                    }}
                    className={`flex h-11 w-full items-center justify-center rounded-xl text-sm font-bold transition-all ${
                        applied
                            ? 'border border-emerald-300/30 bg-emerald-300/10 text-emerald-100 hover:bg-emerald-300/15'
                            : 'bg-gradient-to-r from-blue-500 to-fuchsia-500 text-white shadow-lg shadow-blue-950/40 hover:from-blue-400 hover:to-fuchsia-400'
                    }`}
                >
                    {applied ? 'View Application Status' : 'Apply Now'}
                </button>
            </div>
        </motion.article>
    );
};

export default JobPostingCard;
