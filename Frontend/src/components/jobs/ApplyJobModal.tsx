import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    CheckCircle2, ExternalLink, FileText, Github, Linkedin, Loader2,
    Upload, UserRound, X
} from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

import { JobPosting, Resume } from '../../types';
import { authService } from '../../services/authService';
import { resumeService } from '../../services/resumeService';
import { ApplyJobResponse, jobService } from '../../services/jobService';
import { cacheAppliedJobCard, cacheBoard } from '../../utils/jobBoardSync';

interface ApplyJobModalProps {
    open: boolean;
    job: JobPosting | null;
    onClose: () => void;
    onApplied?: (result: ApplyJobResponse) => void;
}

const isPdfFile = (file: File) =>
    file.type === 'application/pdf' && file.name.toLowerCase().endsWith('.pdf');

const isValidOptionalUrl = (value: string) => {
    if (!value.trim()) return true;
    try {
        const url = new URL(value.trim());
        return ['http:', 'https:'].includes(url.protocol);
    } catch {
        return false;
    }
};

const ApplyJobModal: React.FC<ApplyJobModalProps> = ({ open, job, onClose, onApplied }) => {
    const navigate = useNavigate();
    const [resumes, setResumes] = React.useState<Resume[]>([]);
    const [loadingResumes, setLoadingResumes] = React.useState(false);
    const [checkingApplication, setCheckingApplication] = React.useState(false);
    const [alreadyApplied, setAlreadyApplied] = React.useState(false);
    const [mode, setMode] = React.useState<'saved' | 'upload'>('saved');
    const [selectedResumeId, setSelectedResumeId] = React.useState('');
    const [resumeFile, setResumeFile] = React.useState<File | null>(null);
    const [coverNote, setCoverNote] = React.useState('');
    const [portfolioLink, setPortfolioLink] = React.useState('');
    const [githubLink, setGithubLink] = React.useState('');
    const [linkedinLink, setLinkedinLink] = React.useState('');
    const [submitting, setSubmitting] = React.useState(false);
    const [success, setSuccess] = React.useState(false);

    const user = React.useMemo(() => ({
        name: authService.getUserName() || 'Lumina user',
        email: authService.getUserEmail() || 'Signed in'
    }), [open]);

    React.useEffect(() => {
        if (!open || !job) return;

        setLoadingResumes(true);
        setCheckingApplication(true);
        setAlreadyApplied(false);
        setSuccess(false);
        setMode('saved');
        setSelectedResumeId('');
        setResumeFile(null);
        setCoverNote('');
        setPortfolioLink('');
        setGithubLink('');
        setLinkedinLink('');

        resumeService.getAllResumes()
            .then(fetched => {
                setResumes(fetched);
                if (fetched.length > 0) setSelectedResumeId(String(fetched[0].id));
            })
            .catch(error => {
                console.error('Failed to load resumes:', error);
                setResumes([]);
            })
            .finally(() => setLoadingResumes(false));

        jobService.checkAlreadyApplied(job.id)
            .then(result => setAlreadyApplied(result.applied))
            .catch(error => {
                console.error('Failed to check application status:', error);
            })
            .finally(() => setCheckingApplication(false));
    }, [open, job]);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!isPdfFile(file)) {
            toast.error('Only PDF resumes are allowed.');
            event.target.value = '';
            setResumeFile(null);
            return;
        }

        setResumeFile(file);
    };

    const validate = () => {
        if (!job) return false;

        if (alreadyApplied) {
            toast.info('You have already applied to this job.');
            return false;
        }

        if (mode === 'saved' && !selectedResumeId) {
            toast.error('Choose a Lumina resume or upload a PDF.');
            return false;
        }

        if (mode === 'upload' && !resumeFile) {
            toast.error('Upload a PDF resume to continue.');
            return false;
        }

        if (resumeFile && !isPdfFile(resumeFile)) {
            toast.error('Only PDF resumes are allowed.');
            return false;
        }

        if (![portfolioLink, githubLink, linkedinLink].every(isValidOptionalUrl)) {
            toast.error('Links must start with http:// or https://');
            return false;
        }

        return true;
    };

    const handleSubmit = async () => {
        if (!job || !validate()) return;

        setSubmitting(true);
        try {
            const result = await jobService.applyToJob(job.id, {
                resumeId: mode === 'saved' ? selectedResumeId : undefined,
                resumeFile: mode === 'upload' ? resumeFile : undefined,
                coverNote: coverNote.trim(),
                portfolioLink: portfolioLink.trim(),
                githubLink: githubLink.trim(),
                linkedinLink: linkedinLink.trim()
            });

            if (result.board) cacheBoard(result.board);
            if (result.trackerCard) cacheAppliedJobCard(result.trackerCard);

            setSuccess(true);
            setAlreadyApplied(true);
            onApplied?.(result);
            toast.success('Application submitted. Added to Applied Jobs.');
        } catch (error: any) {
            if (error?.response?.status === 409) {
                setAlreadyApplied(true);
                toast.info('You have already applied to this job.');
                return;
            }

            toast.error(
                error?.response?.data?.message ||
                error?.response?.data?.error ||
                'Could not submit application.'
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AnimatePresence>
            {open && job && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-md sm:p-6"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 14, scale: 0.98 }}
                        transition={{ duration: 0.22 }}
                        className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/95 p-5 text-white shadow-2xl shadow-black/50 sm:p-6"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={onClose}
                            className="absolute right-4 top-4 rounded-full border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
                            aria-label="Close application modal"
                        >
                            <X size={18} />
                        </button>

                        {success ? (
                            <div className="flex min-h-[440px] flex-col items-center justify-center text-center">
                                <motion.div
                                    initial={{ scale: 0.5, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                                    className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-emerald-300/30 bg-emerald-300/10 text-emerald-200"
                                >
                                    <CheckCircle2 size={42} />
                                </motion.div>
                                <h2 className="text-2xl font-bold text-white">Application submitted</h2>
                                <p className="mt-3 max-w-md text-sm leading-6 text-slate-300">
                                    {job.title} at {job.companyName} is now in your tracker under Applied Jobs.
                                </p>
                                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                                    <button
                                        type="button"
                                        onClick={() => navigate('/dashboard')}
                                        className="rounded-xl bg-gradient-to-r from-blue-500 to-fuchsia-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/40"
                                    >
                                        View Application Status
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-bold text-slate-200 hover:bg-white/10"
                                    >
                                        Keep Browsing
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="pr-12">
                                    <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-200/80">Apply to role</p>
                                    <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">{job.title}</h2>
                                    <p className="mt-2 text-sm text-slate-300">{job.companyName}</p>
                                </div>

                                <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-400/10 text-blue-200">
                                            <UserRound size={20} />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-bold text-white">{user.name}</p>
                                            <p className="truncate text-xs text-slate-400">{user.email}</p>
                                        </div>
                                    </div>
                                </div>

                                {checkingApplication ? (
                                    <div className="mt-6 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-4 text-sm text-slate-300">
                                        <Loader2 size={16} className="animate-spin" />
                                        Checking application status...
                                    </div>
                                ) : alreadyApplied ? (
                                    <div className="mt-6 rounded-xl border border-emerald-300/30 bg-emerald-300/10 p-4 text-sm text-emerald-100">
                                        This job is already in your tracker under Applied Jobs.
                                    </div>
                                ) : null}

                                <div className="mt-6 grid gap-5">
                                    <div>
                                        <div className="grid grid-cols-2 rounded-xl border border-white/10 bg-white/[0.04] p-1">
                                            <button
                                                type="button"
                                                onClick={() => setMode('saved')}
                                                className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-bold transition ${
                                                    mode === 'saved' ? 'bg-white text-slate-950' : 'text-slate-300 hover:bg-white/5'
                                                }`}
                                            >
                                                <FileText size={16} />
                                                Lumina Resume
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setMode('upload')}
                                                className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-bold transition ${
                                                    mode === 'upload' ? 'bg-white text-slate-950' : 'text-slate-300 hover:bg-white/5'
                                                }`}
                                            >
                                                <Upload size={16} />
                                                Upload PDF
                                            </button>
                                        </div>

                                        {mode === 'saved' ? (
                                            <div className="mt-3">
                                                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400">
                                                    Resume
                                                </label>
                                                <select
                                                    value={selectedResumeId}
                                                    onChange={(event) => setSelectedResumeId(event.target.value)}
                                                    disabled={loadingResumes || resumes.length === 0}
                                                    className="h-12 w-full rounded-xl border border-white/10 bg-slate-900 px-3 text-sm font-semibold text-white outline-none transition focus:border-blue-300 disabled:cursor-not-allowed disabled:opacity-60"
                                                >
                                                    {loadingResumes ? (
                                                        <option>Loading resumes...</option>
                                                    ) : resumes.length === 0 ? (
                                                        <option>No resumes found</option>
                                                    ) : (
                                                        resumes.map(resume => (
                                                            <option key={String(resume.id)} value={String(resume.id)}>
                                                                {resume.title}
                                                            </option>
                                                        ))
                                                    )}
                                                </select>
                                            </div>
                                        ) : (
                                            <div className="mt-3">
                                                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400">
                                                    PDF Resume
                                                </label>
                                                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-blue-300/30 bg-blue-300/5 px-4 py-8 text-center transition hover:bg-blue-300/10">
                                                    <Upload className="mb-3 text-blue-200" size={26} />
                                                    <span className="text-sm font-bold text-white">
                                                        {resumeFile ? resumeFile.name : 'Choose PDF resume'}
                                                    </span>
                                                    <span className="mt-1 text-xs text-slate-400">PDF only, up to 10 MB</span>
                                                    <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={handleFileChange} />
                                                </label>
                                            </div>
                                        )}
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400">
                                            Cover Note
                                        </label>
                                        <textarea
                                            value={coverNote}
                                            onChange={(event) => setCoverNote(event.target.value)}
                                            rows={4}
                                            maxLength={800}
                                            placeholder="Optional note for the hiring team"
                                            className="w-full resize-none rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-slate-600 focus:border-blue-300"
                                        />
                                    </div>

                                    <div className="grid gap-3 sm:grid-cols-3">
                                        <label className="space-y-2">
                                            <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                                                <ExternalLink size={14} /> Portfolio
                                            </span>
                                            <input
                                                value={portfolioLink}
                                                onChange={(event) => setPortfolioLink(event.target.value)}
                                                placeholder="https://..."
                                                className="h-11 w-full rounded-xl border border-white/10 bg-slate-900 px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-300"
                                            />
                                        </label>
                                        <label className="space-y-2">
                                            <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                                                <Github size={14} /> GitHub
                                            </span>
                                            <input
                                                value={githubLink}
                                                onChange={(event) => setGithubLink(event.target.value)}
                                                placeholder="https://github.com/..."
                                                className="h-11 w-full rounded-xl border border-white/10 bg-slate-900 px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-300"
                                            />
                                        </label>
                                        <label className="space-y-2">
                                            <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                                                <Linkedin size={14} /> LinkedIn
                                            </span>
                                            <input
                                                value={linkedinLink}
                                                onChange={(event) => setLinkedinLink(event.target.value)}
                                                placeholder="https://linkedin.com/in/..."
                                                className="h-11 w-full rounded-xl border border-white/10 bg-slate-900 px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-300"
                                            />
                                        </label>
                                    </div>
                                </div>

                                <div className="mt-7 flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-bold text-slate-200 transition hover:bg-white/10"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={alreadyApplied ? () => navigate('/dashboard') : handleSubmit}
                                        disabled={submitting || checkingApplication}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-fuchsia-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/40 transition hover:from-blue-400 hover:to-fuchsia-400 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {submitting ? <Loader2 size={16} className="animate-spin" /> : null}
                                        {alreadyApplied ? 'View Application Status' : 'Submit Application'}
                                    </button>
                                </div>
                            </>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default ApplyJobModal;
