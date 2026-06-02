import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, PencilLine, Save, Sparkles, Upload, Wand2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useResumeDispatch } from '../../context/ResumeContext';
import { resumeService, MatchScoreResult } from '../../services/resumeService';
import { authService } from '../../services/authService';
import { EXPERIENCE_LEVELS, STORAGE_KEYS, TEMPLATES } from '../../utils/constants';
import { ResumeData } from '../../types';
import { Button } from '../ui/Button';

const MAX_FILE_SIZE = 2 * 1024 * 1024;

const resumeToText = (resume: ResumeData) => [
    resume.summary,
    ...(resume.skills || []),
    ...(resume.experience || []).map(item => `${item.title} ${item.company} ${item.description}`),
    ...(resume.projects || []).map(item => `${item.name} ${item.tech} ${item.description}`),
    ...(resume.education || []).map(item => `${item.degree} ${item.school}`),
    ...(resume.certifications || []).map(item => `${item.name} ${item.issuer}`)
].filter(Boolean).join(' ');

const previewText = (value?: string) => (
    String(value || '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
);

const AIResumeGeneratorPanel: React.FC = () => {
    const navigate = useNavigate();
    const { setResumeData } = useResumeDispatch();
    const [atsResumeFile, setAtsResumeFile] = useState<File | null>(null);
    const [jd, setJd] = useState('');
    const [level, setLevel] = useState('Entry-Level');
    const [template, setTemplate] = useState<string>(TEMPLATES.DETAILED);
    const [generateLoading, setGenerateLoading] = useState(false);
    const [saveGeneratedLoading, setSaveGeneratedLoading] = useState(false);
    const [generatedResume, setGeneratedResume] = useState<ResumeData | null>(null);
    const [generatedFromPdf, setGeneratedFromPdf] = useState(false);
    const [generatedMatch, setGeneratedMatch] = useState<MatchScoreResult | null>(null);

    const requireLogin = () => {
        if (authService.getToken()) return true;
        toast.error('Login to generate and save resumes.');
        navigate('/login');
        return false;
    };

    const validatePdfFile = (file: File) => {
        if (file.size > MAX_FILE_SIZE) {
            toast.error('File size exceeds 2MB limit.');
            return false;
        }
        if (file.type !== 'application/pdf') {
            toast.error('Please upload a PDF file.');
            return false;
        }
        return true;
    };

    const handleAtsFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            if (!validatePdfFile(file)) return;
            setAtsResumeFile(file);
        }
    };

    const handleGenerateResume = async () => {
        if (!requireLogin()) return;

        const trimmedJd = jd.trim();
        if (!atsResumeFile && trimmedJd.length < 80) {
            toast.error('Upload your old resume PDF or paste a fuller job description.');
            return;
        }

        setGenerateLoading(true);
        setGeneratedMatch(null);
        try {
            const resume = atsResumeFile
                ? await resumeService.generateResumeFromPdf({ file: atsResumeFile, jd: trimmedJd, level, template })
                : await resumeService.generateResume({ jd: trimmedJd, level, template });

            if (resume?.fallback) {
                toast.error(resume.reason || 'AI generation failed. Please check your Gemini API key and quota.');
                return;
            }

            setGeneratedFromPdf(Boolean(atsResumeFile));
            setGeneratedResume(resume);
            setResumeData(resume);
            localStorage.setItem(STORAGE_KEYS.RESUME_DATA, JSON.stringify(resume));

            if (trimmedJd.length >= 80) {
                try {
                    const match = await resumeService.analyzeMatchScore({
                        resumeText: resumeToText(resume),
                        jobDescription: trimmedJd
                    });
                    setGeneratedMatch(match);
                } catch (matchError) {
                    console.warn('Generated resume match score failed', matchError);
                }
            }

            toast.success(atsResumeFile ? 'ATS-friendly resume generated from PDF.' : 'AI resume generated.');
        } catch (err: any) {
            const errorMsg = err.response?.data?.error || err.response?.data?.message || 'Failed to generate resume.';
            toast.error(errorMsg);
        } finally {
            setGenerateLoading(false);
        }
    };

    const handleOpenGeneratedInEditor = () => {
        if (!generatedResume || !requireLogin()) return;
        setResumeData(generatedResume);
        localStorage.setItem(STORAGE_KEYS.RESUME_DATA, JSON.stringify(generatedResume));
        navigate('/editor', { state: { template: generatedFromPdf ? TEMPLATES.COMPACT : template, viewMode: 'split', atsMode: generatedFromPdf } });
    };

    const handleSaveGeneratedResume = async () => {
        if (!generatedResume || !requireLogin()) return;

        setSaveGeneratedLoading(true);
        try {
            const titleName = generatedResume.personalInfo?.fullName || 'Generated';
            const payload = {
                title: `${titleName} - ${generatedFromPdf ? 'ATS Resume' : 'AI Resume'}`,
                content: generatedResume,
                template: generatedFromPdf ? TEMPLATES.COMPACT : template,
                updatedAt: new Date().toISOString()
            };

            const response = await resumeService.saveResume(payload);
            const savedResume = response?.resume ? { ...response.resume, content: generatedResume } : payload;
            const savedResumes = localStorage.getItem('savedResumes');
            const resumes = savedResumes ? JSON.parse(savedResumes) : [];
            resumes.unshift(savedResume);
            localStorage.setItem('savedResumes', JSON.stringify(resumes));

            toast.success('Generated resume saved.');
        } catch (err: any) {
            const errorMsg = err.response?.data?.message || 'Failed to save generated resume.';
            toast.error(errorMsg);
        } finally {
            setSaveGeneratedLoading(false);
        }
    };

    return (
        <section id="ai-resume-generator" className="py-16 md:py-24 bg-white border-y border-gray-100">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-[0.82fr_1.18fr] gap-8 lg:gap-12 items-start">
                    <div>
                        <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-blue-700">
                            <Sparkles size={14} />
                            AI Resume Generator
                        </div>
                        <h2 className="mt-5 text-3xl md:text-4xl font-black tracking-tight text-gray-950">
                            Generate a clean ATS resume from your current resume or a job description.
                        </h2>
                        <p className="mt-4 text-base leading-7 text-gray-600">
                            Build an editable resume draft, check match keywords, then save or open it in the editor.
                        </p>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, y: 14 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        className="rounded-2xl border border-gray-200 bg-white p-5 md:p-6 shadow-[0_24px_80px_-40px_rgba(15,23,42,0.35)]"
                    >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1">
                                <label className="text-xs font-medium text-gray-600 ml-1">Experience Level</label>
                                <select
                                    value={level}
                                    onChange={(e) => setLevel(e.target.value)}
                                    className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-blue-500/50 focus:shadow-[0_0_0_4px_rgba(59,130,246,0.1)] transition-all"
                                >
                                    {EXPERIENCE_LEVELS.map(item => (
                                        <option key={item.id} value={item.id}>{item.label} ({item.years})</option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-medium text-gray-600 ml-1">Template Style</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {[
                                        { id: TEMPLATES.DETAILED, label: 'Detailed' },
                                        { id: TEMPLATES.COMPACT, label: 'Compact' }
                                    ].map(item => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => setTemplate(item.id)}
                                            className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition-all ${template === item.id ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300'}`}
                                        >
                                            {item.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 space-y-2">
                            <label className="text-xs font-medium text-gray-600 ml-1">Old Resume <span className="text-gray-400">(PDF)</span></label>
                            <div
                                className={`relative overflow-hidden border border-dashed rounded-xl p-4 flex flex-col items-center justify-center transition-all cursor-pointer group hover:bg-indigo-50/30 ${atsResumeFile ? 'border-indigo-400/50 bg-indigo-50/10' : 'border-gray-200 hover:border-indigo-300'}`}
                                style={{ backgroundImage: `url("data:image/svg+xml,%3csvg width='100%25' height='100%25' xmlns='http://www.w3.org/2000/svg'%3e%3crect width='100%25' height='100%25' fill='none' rx='12' ry='12' stroke='%23CACACAFF' stroke-width='1.5' stroke-dasharray='8%2c 8' stroke-dashoffset='0' stroke-linecap='square'/%3e%3c/svg%3e")`, border: 'none' }}
                                onClick={() => document.getElementById('home-ats-resume-upload')?.click()}
                            >
                                <input
                                    type="file"
                                    id="home-ats-resume-upload"
                                    className="hidden"
                                    accept=".pdf"
                                    onChange={handleAtsFileChange}
                                />
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 transition-all duration-300 ${atsResumeFile ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-50 text-gray-400 group-hover:bg-white group-hover:scale-110 group-hover:shadow-lg'}`}>
                                    {atsResumeFile ? <FileText size={20} /> : <Upload size={20} className="text-indigo-400/80" />}
                                </div>
                                <p className={`text-sm font-semibold transition-colors text-center ${atsResumeFile ? 'text-indigo-600' : 'text-gray-500 group-hover:text-gray-800'}`}>
                                    {atsResumeFile ? atsResumeFile.name : 'Upload old resume PDF'}
                                </p>
                                <p className="text-[10px] text-gray-400 mt-1 text-center">
                                    {atsResumeFile ? 'This PDF will be rewritten into ATS-friendly sections.' : 'Optional: leave empty to generate only from job description.'}
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 space-y-1">
                            <label className="text-xs font-medium text-gray-600 ml-1">Job Description <span className="text-gray-400">(optional with PDF)</span></label>
                            <textarea
                                value={jd}
                                onChange={(e) => setJd(e.target.value)}
                                placeholder="Paste a job description if you want the resume tailored to a role..."
                                className="w-full min-h-[190px] resize-none p-3 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-blue-500/50 focus:shadow-[0_0_0_4px_rgba(59,130,246,0.1)] transition-all placeholder:text-gray-300"
                            />
                            <p className="text-[10px] text-gray-400 ml-1">{jd.trim().length} characters</p>
                        </div>

                        <Button
                            onClick={handleGenerateResume}
                            disabled={generateLoading}
                            className="mt-4 w-full relative flex items-center justify-center py-3 text-sm font-bold tracking-wide shadow-xl shadow-indigo-500/20 rounded-xl bg-gradient-to-t from-indigo-700 to-blue-600 hover:from-indigo-600 hover:to-blue-500 hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:translate-y-0 active:shadow-sm transition-all duration-300 disabled:opacity-70 disabled:hover:translate-y-0"
                        >
                            {generateLoading ? <Wand2 className="mr-2 animate-spin" size={16} /> : <Sparkles size={18} strokeWidth={3} className="mr-2" />}
                            {generateLoading ? 'Generating...' : atsResumeFile ? 'Generate ATS Resume from PDF' : 'Generate AI Resume'}
                        </Button>

                        {generatedResume && (
                            <motion.div
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="mt-5 border border-gray-100 rounded-2xl bg-white/90 p-4 space-y-4"
                            >
                                <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
                                    <div>
                                        <p className="text-xs uppercase tracking-wide font-bold text-gray-400">Generated Draft</p>
                                        <h3 className="text-xl font-bold text-gray-900">{generatedResume.personalInfo?.fullName || 'AI Resume'}</h3>
                                        <p className="text-sm text-gray-500">
                                            {generatedFromPdf ? 'ATS-friendly PDF rewrite' : generatedResume.skills?.slice(0, 6).join(', ')}
                                        </p>
                                    </div>
                                    {generatedMatch && (
                                        <div className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-black border-4 ${generatedMatch.score >= 80 ? 'bg-green-50 text-green-700 border-green-100' : generatedMatch.score >= 60 ? 'bg-blue-50 text-blue-700 border-blue-100' : 'bg-orange-50 text-orange-700 border-orange-100'}`}>
                                            {generatedMatch.score}
                                        </div>
                                    )}
                                </div>

                                <section>
                                    <h4 className="text-sm font-bold text-gray-800 mb-1">Summary</h4>
                                    <p className="text-sm text-gray-600 leading-relaxed">{previewText(generatedResume.summary)}</p>
                                </section>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <Button
                                        onClick={handleSaveGeneratedResume}
                                        disabled={saveGeneratedLoading}
                                        className="flex items-center justify-center gap-2 py-3 rounded-xl bg-slate-900 hover:bg-slate-800"
                                    >
                                        {saveGeneratedLoading ? <Wand2 size={16} className="animate-spin" /> : <Save size={16} />}
                                        {saveGeneratedLoading ? 'Saving...' : 'Save Resume'}
                                    </Button>
                                    <Button
                                        onClick={handleOpenGeneratedInEditor}
                                        className="flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-500"
                                    >
                                        <PencilLine size={16} />
                                        Edit Resume
                                    </Button>
                                </div>
                            </motion.div>
                        )}
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

export default AIResumeGeneratorPanel;
