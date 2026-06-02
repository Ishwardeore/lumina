import React, { useState } from 'react';
import { toast } from 'sonner';
import { useLocation, useNavigate } from 'react-router-dom';
import { resumeService, MatchScoreResult } from '../services/resumeService'; // Service Layer
import { authService } from '../services/authService';
import { Button } from '../components/ui/Button';
// import { TextArea } from '../components/ui/TextArea';
import { ArrowLeft, FileText, Upload, Plus, Briefcase, Wand2, Target, CheckCircle2, AlertTriangle, Sparkles, Gauge, Lightbulb } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

const Generator: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const initialTab = new URLSearchParams(location.search).get('tab') === 'match' ? 'match' : 'import';
    const [loading] = useState<boolean>(false); // kept for modal logic structure
    const [activeTab, setActiveTab] = useState<'import' | 'match'>(initialTab);

    // Import Form State
    const [companyName, setCompanyName] = useState('');
    const [role, setRole] = useState('');

    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [importLoading, setImportLoading] = useState(false);
    const [matchResumeText, setMatchResumeText] = useState('');
    const [matchJobDescription, setMatchJobDescription] = useState('');
    const [matchLoading, setMatchLoading] = useState(false);
    const [matchResult, setMatchResult] = useState<MatchScoreResult | null>(null);

    React.useEffect(() => {
        setActiveTab(new URLSearchParams(location.search).get('tab') === 'match' ? 'match' : 'import');
    }, [location.search]);

    const resumeCharacters = matchResumeText.trim().length;
    const jobDescriptionCharacters = matchJobDescription.trim().length;
    const resumeReadiness = Math.min(100, Math.round((resumeCharacters / 900) * 100));
    const jobDescriptionReadiness = Math.min(100, Math.round((jobDescriptionCharacters / 1200) * 100));
    const matchInputsReady = resumeCharacters >= 80 && jobDescriptionCharacters >= 80;

    const validatePdfFile = (file: File) => {
        if (file.size > MAX_FILE_SIZE) {
            toast.error("File size exceeds 2MB limit.");
            return false;
        }
        if (file.type !== 'application/pdf') {
            toast.error("Please upload a PDF file.");
            return false;
        }
        return true;
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            if (!validatePdfFile(file)) return;
            setSelectedFile(file);
            // toast.success("Resume attached!");
        }
    };

    const handleAddToTracker = async () => {
        // Validation
        if (!companyName.trim() || !role.trim()) {
            toast.error("Please enter Company Name and Role.");
            return;
        }

        setImportLoading(true);
        try {
            let linkedResumeId: number | string | undefined = undefined;

            // 1. Handle File Upload (Import Resume)
            if (selectedFile) {
                try {
                    const response = await resumeService.importResume(selectedFile);
                    if (response && response.resume && response.resume.id) {
                        linkedResumeId = response.resume.id;
                        // toast.success("Resume uploaded and linked!");
                    }
                } catch (error) {
                    console.error("Failed to upload resume:", error);
                    toast.error("Failed to upload resume, but adding job anyway.");
                }
            }

            // 2. Prepare New Job Card
            const newJob: any = { // Using any to bypass strict type checking for simpler state mgmt here
                id: Date.now().toString(),
                company: companyName,
                role: role,
                // link: jobLink, // If JobCard supports it
                date: new Date(),
                linkedResumeId: linkedResumeId,
                history: [{
                    status: 'saved',
                    date: new Date().toISOString(),
                    type: 'manual'
                }],
                description: '' // Default description empty
            };

            // 3. Update Board Logic (LocalStorage + Backend)
            const userEmail = authService.getUserEmail() || 'guest';
            const storageKey = `jobColumns_${userEmail}`;

            // Fetch current board
            let columns = [];
            try {
                // Try backend first if logged in
                if (authService.getToken()) {
                    const backendBoard = await authService.getBoard();
                    if (backendBoard && Array.isArray(backendBoard) && backendBoard.length > 0) {
                        columns = backendBoard;
                    }
                }
            } catch (err) {
                console.warn("Backend fetch failed, falling back to local storage");
            }

            if (columns.length === 0) {
                // Fallback to local storage or defaults
                const saved = localStorage.getItem(storageKey);
                if (saved) {
                    columns = JSON.parse(saved);
                } else {
                    columns = [
                        { id: 'saved', title: 'Wishlist / Saved', items: [] },
                        { id: 'applied', title: 'Applied Jobs', items: [] },
                        // ... others implied
                    ];
                }
            }

            // Find 'applied' column or fallback to first
            const targetColId = 'saved';
            const colIndex = columns.findIndex((c: any) => c.id === targetColId);

            if (colIndex !== -1) {
                columns[colIndex].items = [newJob, ...columns[colIndex].items];
            } else {
                // If 'applied' missing, put in first
                if (columns.length > 0) columns[0].items = [newJob, ...columns[0].items];
            }

            // 4. Save Updates
            localStorage.setItem(storageKey, JSON.stringify(columns));
            if (authService.getToken()) {
                await authService.updateBoard(columns);
            }

            toast.success("Job added to wishlist.");

            // Reset form
            setCompanyName('');
            setRole('');

            setSelectedFile(null);

            // Optional: Redirect or stay
            navigate('/dashboard');

        } catch (error) {
            console.error(error);
            toast.error("Failed to add job to tracker.");
        } finally {
            setImportLoading(false);
        }
    };

    const handleMatchScore = async () => {
        if (matchResumeText.trim().length < 80) {
            toast.error("Paste more resume content for an accurate score.");
            return;
        }

        if (matchJobDescription.trim().length < 80) {
            toast.error("Paste the full job description for an accurate score.");
            return;
        }

        setMatchLoading(true);
        try {
            const result = await resumeService.analyzeMatchScore({
                resumeText: matchResumeText,
                jobDescription: matchJobDescription
            });
            setMatchResult(result);
            toast.success("Resume match score ready.");
        } catch (err: any) {
            const errorMsg = err.response?.data?.message || "Failed to analyze resume match.";
            toast.error(errorMsg);
        } finally {
            setMatchLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 relative flex flex-col items-center p-4 py-8 md:justify-center selection:bg-blue-100 selection:text-blue-900 overflow-y-auto">
            {/* Simple Header Breadcrumb - Moved into flow to prevent overlap */}
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-6xl mb-6 z-20"
            >
                <button
                    onClick={() => navigate('/dashboard')}
                    className="group flex items-center gap-2 px-4 py-2 rounded-full bg-white/50 backdrop-blur-sm border border-white/60 shadow-sm hover:shadow-md hover:bg-white/80 transition-all duration-300"
                >
                    <div className="bg-white p-1 rounded-full text-slate-400 group-hover:text-blue-600 transition-colors">
                        <ArrowLeft size={14} />
                    </div>
                    <span className="text-sm font-semibold text-slate-600 group-hover:text-slate-900 pr-1">Dashboard</span>
                </button>
            </motion.div>

            {/* Background Decor */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-gradient-to-b from-blue-50/80 via-indigo-50/50 to-transparent"></div>
                <div className="absolute -top-20 right-0 w-[500px] h-[500px] bg-blue-400/20 rounded-full blur-[100px] mix-blend-multiply animate-blob"></div>
                <div className="absolute top-40 -left-20 w-[400px] h-[400px] bg-purple-400/20 rounded-full blur-[100px] mix-blend-multiply animate-blob animation-delay-2000"></div>
                <div className="absolute -bottom-20 left-1/3 w-[500px] h-[500px] bg-indigo-400/20 rounded-full blur-[100px] mix-blend-multiply animate-blob animation-delay-4000"></div>
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150"></div>
            </div>

            <div className="max-w-6xl w-full relative z-10 mx-auto">
                {/* Main Form Panel */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ type: "spring", duration: 0.5, bounce: 0.3 }}
                    className='w-full'
                >
                    <div className="relative">
                        <div className="relative">

                            {activeTab === 'import' ? (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="space-y-5"
                                >
                                    <div className="overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-900 text-white shadow-xl shadow-blue-950/10">
                                        <div className="relative p-5 sm:p-6">
                                            <div className="absolute right-4 top-4 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                                                Tracker Ready
                                            </div>
                                            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                                                <div className="max-w-xl">
                                                    <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                                                        <Briefcase size={14} />
                                                        Application Intake
                                                    </div>
                                                    <h2 className="text-3xl font-black tracking-normal !text-white drop-shadow-sm">New Resume Workspace</h2>
                                                    <p className="mt-2 max-w-lg text-sm leading-6 !text-blue-50 drop-shadow-sm">
                                                        Capture the company, role, and resume file in one focused workspace before adding it to your board.
                                                    </p>
                                                </div>
                                                <div className="grid grid-cols-3 gap-2 lg:w-80">
                                                    {[
                                                        ['Company', companyName.trim() ? 'Done' : 'Empty'],
                                                        ['Role', role.trim() ? 'Done' : 'Empty'],
                                                        ['Resume', selectedFile ? 'PDF' : 'Optional']
                                                    ].map(([label, value]) => (
                                                        <div key={label} className="rounded-2xl border border-white/10 bg-white/10 p-3">
                                                            <p className="text-[10px] font-bold uppercase tracking-wide !text-blue-50/80">{label}</p>
                                                            <p className="mt-1 text-sm font-black !text-white">{value}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_360px]">
                                        <div className="space-y-5">
                                            <section className="rounded-2xl border border-blue-100 bg-white/90 p-5 shadow-sm backdrop-blur">
                                                <div className="mb-4 flex items-center gap-3">
                                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                                        <Briefcase size={19} />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-base font-black text-gray-900">Role Details</h3>
                                                        <p className="text-xs text-gray-500">Name the opportunity before it goes to your board.</p>
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                    <div className="space-y-2">
                                                        <label className="text-xs font-bold uppercase tracking-wide text-gray-400">Company Name</label>
                                                        <input
                                                            value={companyName}
                                                            onChange={(e) => setCompanyName(e.target.value)}
                                                            placeholder="e.g. Acme Corp"
                                                            className="h-12 w-full rounded-xl border border-gray-100 bg-gray-50/70 px-4 text-sm font-semibold text-gray-800 outline-none transition-all placeholder:text-gray-300 focus:border-blue-400 focus:bg-white focus:shadow-[0_0_0_4px_rgba(59,130,246,0.08)]"
                                                        />
                                                    </div>

                                                    <div className="space-y-2">
                                                        <label className="text-xs font-bold uppercase tracking-wide text-gray-400">Role / Position</label>
                                                        <input
                                                            value={role}
                                                            onChange={(e) => setRole(e.target.value)}
                                                            placeholder="e.g. Product Manager"
                                                            className="h-12 w-full rounded-xl border border-gray-100 bg-gray-50/70 px-4 text-sm font-semibold text-gray-800 outline-none transition-all placeholder:text-gray-300 focus:border-indigo-400 focus:bg-white focus:shadow-[0_0_0_4px_rgba(99,102,241,0.08)]"
                                                        />
                                                    </div>
                                                </div>
                                            </section>

                                            <section className="rounded-2xl border border-indigo-100 bg-white/90 p-5 shadow-sm backdrop-blur">
                                                <div className="mb-4 flex items-center gap-3">
                                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                                                        <Upload size={19} />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-base font-black text-gray-900">Attach Resume</h3>
                                                        <p className="text-xs text-gray-500">Upload the PDF you want linked to this opportunity.</p>
                                                    </div>
                                                </div>

                                                <div
                                                    className={`relative flex min-h-52 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed p-6 text-center transition-all ${
                                                        selectedFile
                                                            ? 'border-blue-300 bg-blue-50/70'
                                                            : 'border-gray-200 bg-gray-50/70 hover:border-blue-300 hover:bg-blue-50/50'
                                                    }`}
                                                    onClick={() => document.getElementById('resume-upload')?.click()}
                                                >
                                                    <input
                                                        type="file"
                                                        id="resume-upload"
                                                        className="hidden"
                                                        accept=".pdf"
                                                        onChange={handleFileChange}
                                                    />
                                                    <div className={`mb-3 flex h-14 w-14 items-center justify-center rounded-2xl transition-all ${
                                                        selectedFile ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'bg-white text-blue-500 shadow-sm'
                                                    }`}>
                                                        {selectedFile ? <FileText size={25} /> : <Upload size={25} />}
                                                    </div>
                                                    <p className={`max-w-sm text-sm font-black ${selectedFile ? 'text-blue-700' : 'text-gray-700'}`}>
                                                        {selectedFile ? selectedFile.name : 'Click to upload your resume PDF'}
                                                    </p>
                                                    <p className="mt-2 text-xs text-gray-400">PDF only, up to 2MB</p>
                                                </div>
                                            </section>
                                        </div>

                                        <aside className="rounded-2xl border border-gray-100 bg-white/90 p-5 shadow-sm backdrop-blur lg:sticky lg:top-24 lg:self-start">
                                            <div className="mb-5 flex items-center gap-3">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                                                    <Gauge size={19} />
                                                </div>
                                                <div>
                                                    <h3 className="text-base font-black text-gray-900">Tracker Preview</h3>
                                                    <p className="text-xs text-gray-500">Review before adding it.</p>
                                                </div>
                                            </div>

                                            <div className="space-y-3">
                                                {[
                                                    ['Company', companyName.trim() || 'Not set'],
                                                    ['Role', role.trim() || 'Not set'],
                                                    ['Resume', selectedFile ? selectedFile.name : 'No PDF attached']
                                                ].map(([label, value]) => (
                                                    <div key={label} className="rounded-xl border border-gray-100 bg-gray-50/80 p-3">
                                                        <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">{label}</p>
                                                        <p className="mt-1 truncate text-sm font-black text-gray-900" title={value}>{value}</p>
                                                    </div>
                                                ))}
                                            </div>

                                            <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
                                                <div className="flex items-start gap-3">
                                                    <CheckCircle2 className="mt-0.5 text-blue-600" size={18} />
                                                    <div>
                                                        <p className="text-sm font-black text-gray-900">Board destination</p>
                                                        <p className="mt-1 text-xs leading-5 text-gray-500">This entry will be saved to your wishlist so you can move it through your job pipeline later.</p>
                                                    </div>
                                                </div>
                                            </div>

                                            <Button
                                                onClick={handleAddToTracker}
                                                disabled={importLoading}
                                                className="mt-5 flex h-14 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 text-sm font-black tracking-wide text-white shadow-xl shadow-blue-500/25 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-blue-500/40 active:translate-y-0 active:shadow-sm disabled:opacity-70 disabled:hover:translate-y-0"
                                            >
                                                {importLoading ? <Wand2 className="mr-2 animate-spin" size={18} /> : <Plus size={18} strokeWidth={3} className="mr-2" />}
                                                {importLoading ? 'Adding...' : 'Add to Job Tracker'}
                                            </Button>
                                        </aside>
                                    </div>
                                </motion.div>
                            ) : (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="space-y-5"
                                >
                                    <div className="overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-950 via-blue-900 to-slate-900 text-white shadow-xl shadow-indigo-950/10">
                                        <div className="relative p-5">
                                            <div className="absolute right-4 top-4 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                                                ATS Lens
                                            </div>
                                            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                                                <div className="max-w-md">
                                                    <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                                                        <Sparkles size={14} />
                                                        Match Intelligence
                                                    </div>
                                                    <h3 className="text-2xl font-black tracking-normal !text-white drop-shadow-sm">Resume Match Lab</h3>
                                                    <p className="mt-2 text-sm leading-6 !text-blue-50 drop-shadow-sm">
                                                        Compare your resume against the role, then tune keywords, depth, and measurable impact.
                                                    </p>
                                                </div>
                                                <div className="grid grid-cols-2 gap-2 sm:w-56">
                                                    <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
                                                        <p className="text-[10px] font-bold uppercase tracking-wide !text-blue-50/80">Resume</p>
                                                        <p className="mt-1 text-xl font-black !text-white">{resumeCharacters}</p>
                                                    </div>
                                                    <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
                                                        <p className="text-[10px] font-bold uppercase tracking-wide !text-blue-50/80">Role Text</p>
                                                        <p className="mt-1 text-xl font-black !text-white">{jobDescriptionCharacters}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                        <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
                                            <div className="mb-3 flex items-center justify-between gap-3">
                                                <div className="flex items-center gap-2">
                                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                                        <FileText size={18} />
                                                    </div>
                                                    <div>
                                                        <label className="text-sm font-bold text-gray-900">Resume Signal</label>
                                                        <p className="text-xs text-gray-400">{resumeCharacters} characters captured</p>
                                                    </div>
                                                </div>
                                                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">
                                                    {resumeReadiness}%
                                                </span>
                                            </div>
                                            <textarea
                                                value={matchResumeText}
                                                onChange={(e) => setMatchResumeText(e.target.value)}
                                                placeholder="Paste your resume summary, skills, projects, and experience..."
                                                className="h-56 w-full resize-none rounded-xl border border-gray-100 bg-gray-50/70 p-3 text-sm leading-6 text-gray-700 outline-none transition-all placeholder:text-gray-300 focus:border-blue-400 focus:bg-white focus:shadow-[0_0_0_4px_rgba(59,130,246,0.08)]"
                                            />
                                            <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
                                                <div className="h-full rounded-full bg-blue-500 transition-all duration-500" style={{ width: `${resumeReadiness}%` }} />
                                            </div>
                                        </div>

                                        <div className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm">
                                            <div className="mb-3 flex items-center justify-between gap-3">
                                                <div className="flex items-center gap-2">
                                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                                                        <Target size={18} />
                                                    </div>
                                                    <div>
                                                        <label className="text-sm font-bold text-gray-900">Role Blueprint</label>
                                                        <p className="text-xs text-gray-400">{jobDescriptionCharacters} characters captured</p>
                                                    </div>
                                                </div>
                                                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700">
                                                    {jobDescriptionReadiness}%
                                                </span>
                                            </div>
                                            <textarea
                                                value={matchJobDescription}
                                                onChange={(e) => setMatchJobDescription(e.target.value)}
                                                placeholder="Paste the full job description here..."
                                                className="h-56 w-full resize-none rounded-xl border border-gray-100 bg-gray-50/70 p-3 text-sm leading-6 text-gray-700 outline-none transition-all placeholder:text-gray-300 focus:border-indigo-400 focus:bg-white focus:shadow-[0_0_0_4px_rgba(99,102,241,0.08)]"
                                            />
                                            <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
                                                <div className="h-full rounded-full bg-indigo-500 transition-all duration-500" style={{ width: `${jobDescriptionReadiness}%` }} />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto] md:items-center">
                                        <div className="rounded-2xl border border-gray-100 bg-gray-50/80 p-4">
                                            <div className="flex items-center gap-3">
                                                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${matchInputsReady ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                                                    <Gauge size={19} />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-gray-900">{matchInputsReady ? 'Ready for analysis' : 'Add more detail for a cleaner read'}</p>
                                                    <p className="text-xs text-gray-500">Minimum signal: 80 characters in each field.</p>
                                                </div>
                                            </div>
                                        </div>

                                        <Button
                                            onClick={handleMatchScore}
                                            disabled={matchLoading}
                                            className="relative flex h-14 min-w-52 items-center justify-center rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 px-6 text-sm font-black tracking-wide text-white shadow-xl shadow-blue-500/25 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-blue-500/40 active:translate-y-0 active:shadow-sm disabled:opacity-70 disabled:hover:translate-y-0"
                                        >
                                            {matchLoading ? <Wand2 className="mr-2 animate-spin" size={18} /> : <Sparkles size={18} strokeWidth={3} className="mr-2" />}
                                            {matchLoading ? 'Analyzing...' : 'Run Match Lab'}
                                        </Button>
                                    </div>

                                    {matchResult && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 12 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-xl shadow-slate-200/60"
                                        >
                                            <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr]">
                                                <div className="bg-slate-950 p-5 text-white">
                                                    <p className="mb-4 text-xs font-bold uppercase tracking-wide text-blue-200/70">Match Result</p>
                                                    <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-full p-2" style={{ background: `conic-gradient(${matchResult.score >= 80 ? '#22c55e' : matchResult.score >= 60 ? '#3b82f6' : '#f59e0b'} ${matchResult.score * 3.6}deg, rgba(255,255,255,0.12) 0deg)` }}>
                                                        <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-slate-950">
                                                            <span className="text-4xl font-black">{matchResult.score}</span>
                                                            <span className="text-xs font-bold text-slate-400">out of 100</span>
                                                        </div>
                                                    </div>
                                                    <h3 className="mt-5 text-center text-xl font-black">{matchResult.verdict}</h3>
                                                    <p className="mt-2 text-center text-sm leading-6 text-slate-300">
                                                        Tune the gaps below before tailoring the final resume.
                                                    </p>
                                                </div>

                                                <div className="space-y-5 p-5">
                                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                                        {([
                                                            ['Keywords', matchResult.breakdown.keywordCoverage, 'bg-blue-500'],
                                                            ['Depth', matchResult.breakdown.resumeDepth, 'bg-emerald-500'],
                                                            ['Metrics', matchResult.breakdown.measurableImpact, 'bg-amber-500']
                                                        ] as Array<[string, number, string]>).map(([label, value, color]) => (
                                                            <div key={label} className="rounded-2xl border border-gray-100 bg-gray-50/80 p-4">
                                                                <div className="mb-3 flex items-center justify-between gap-3">
                                                                    <p className="text-xs font-bold uppercase tracking-wide text-gray-400">{label}</p>
                                                                    <p className="text-lg font-black text-gray-900">{value}%</p>
                                                                </div>
                                                                <div className="h-2 overflow-hidden rounded-full bg-white">
                                                                    <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>

                                                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                                        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4">
                                                            <div className="mb-3 flex items-center gap-2">
                                                                <CheckCircle2 size={17} className="text-emerald-600" />
                                                                <h4 className="text-sm font-black text-gray-900">Matched Keywords</h4>
                                                            </div>
                                                            <div className="flex flex-wrap gap-2">
                                                                {matchResult.matchedKeywords.length ? matchResult.matchedKeywords.map(keyword => (
                                                                    <span key={keyword} className="rounded-full border border-emerald-100 bg-white px-3 py-1 text-xs font-bold text-emerald-700">{keyword}</span>
                                                                )) : <p className="text-xs text-gray-400">No strong keyword matches yet.</p>}
                                                            </div>
                                                        </div>

                                                        <div className="rounded-2xl border border-amber-100 bg-amber-50/40 p-4">
                                                            <div className="mb-3 flex items-center gap-2">
                                                                <AlertTriangle size={17} className="text-amber-600" />
                                                                <h4 className="text-sm font-black text-gray-900">Missing Keywords</h4>
                                                            </div>
                                                            <div className="flex flex-wrap gap-2">
                                                                {matchResult.missingKeywords.length ? matchResult.missingKeywords.map(keyword => (
                                                                    <span key={keyword} className="rounded-full border border-amber-100 bg-white px-3 py-1 text-xs font-bold text-amber-700">{keyword}</span>
                                                                )) : <p className="text-xs text-gray-400">No missing keywords detected.</p>}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4">
                                                        <div className="mb-3 flex items-center gap-2">
                                                            <Lightbulb size={17} className="text-blue-600" />
                                                            <h4 className="text-sm font-black text-gray-900">Suggested Improvements</h4>
                                                        </div>
                                                        <div className="space-y-3">
                                                            {matchResult.suggestions.map((suggestion) => (
                                                                <div key={suggestion} className="flex items-start gap-3 rounded-xl bg-white p-3 text-sm text-gray-600 shadow-sm">
                                                                    <span className="mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-[10px] font-black text-blue-700">+</span>
                                                                    <p>{suggestion}</p>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </motion.div>
                            )}
                        </div>
                    </div>
                </motion.div>
            </div>

            {/* Stepper Loading Modal -- Unchanged but styled slightly better if shown */}
            <AnimatePresence>
                {loading && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4"
                    >
                        {/* ... Existing Loading Content ... */}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};



export default Generator;
