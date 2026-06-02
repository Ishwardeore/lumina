import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowLeft, Briefcase, Calendar, MapPin, DollarSign, Trash2, Eye, AlertCircle,
    Loader2, Filter, ChevronRight, Badge
} from 'lucide-react';
import { toast } from 'sonner';

import AppHeader from '../components/layout/AppHeader';
import { Button } from '../components/ui/Button';
import { authService } from '../services/authService';
import { jobService, UpdateApplicationStatusPayload } from '../services/jobService';
import { JobApplication } from '../types';

const APPLICATION_STATUSES = [
    { value: 'Applied', label: 'Applied', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
    { value: 'Screening', label: 'Screening', color: 'bg-orange-500/20 text-orange-300 border-orange-500/30' },
    { value: 'Aptitude', label: 'Aptitude', color: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30' },
    { value: 'Technical', label: 'Technical', color: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' },
    { value: 'Interview', label: 'Interview', color: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
    { value: 'Offer', label: 'Offer', color: 'bg-green-500/20 text-green-300 border-green-500/30' },
    { value: 'Rejected', label: 'Rejected', color: 'bg-red-500/20 text-red-300 border-red-500/30' },
    { value: 'Ghosted', label: 'Ghosted', color: 'bg-gray-500/20 text-gray-300 border-gray-500/30' }
];

const getStatusColor = (status: string) => {
    const statusObj = APPLICATION_STATUSES.find(s => s.value === status);
    return statusObj?.color || 'bg-gray-500/20 text-gray-300 border-gray-500/30';
};

const ApplicationCard: React.FC<{
    application: JobApplication;
    onUpdate: (appId: string, status: string) => void;
    onDelete: (appId: string) => void;
    onView: (application: JobApplication) => void;
    loading: boolean;
}> = ({ application, onUpdate, onDelete, onView, loading }) => {
    const job = application.Job;
    const [showStatusMenu, setShowStatusMenu] = React.useState(false);
    const [isDeleting, setIsDeleting] = React.useState(false);

    if (!job) return null;

    return (
        <div className="group rounded-lg border border-white/10 bg-slate-900/50 p-4 transition hover:border-white/20 hover:bg-slate-900/70 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                {/* Left content */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-3 mb-3">
                        {job.companyLogo && (
                            <img
                                src={job.companyLogo}
                                alt={job.companyName}
                                className="h-10 w-10 flex-shrink-0 rounded-lg object-cover"
                            />
                        )}
                        <div className="flex-1 min-w-0">
                            <h3 className="text-lg font-bold text-white truncate">{job.title}</h3>
                            <p className="text-sm text-slate-400">{job.companyName}</p>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-sm text-slate-400 mb-3">
                        {job.location && (
                            <div className="flex items-center gap-1">
                                <MapPin size={14} />
                                <span>{job.location}</span>
                            </div>
                        )}
                        {job.salary && (
                            <div className="flex items-center gap-1">
                                <DollarSign size={14} />
                                <span>{job.salary}</span>
                            </div>
                        )}
                        {application.appliedAt && (
                            <div className="flex items-center gap-1">
                                <Calendar size={14} />
                                <span>
                                    {new Date(application.appliedAt).toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric'
                                    })}
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-2 mb-3">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${getStatusColor(application.status)}`}>
                            <span className={`h-2 w-2 rounded-full ${
                                application.status === 'Offer' ? 'bg-green-400' :
                                application.status === 'Rejected' ? 'bg-red-400' :
                                application.status === 'Applied' ? 'bg-blue-400' :
                                'bg-slate-400'
                            }`} />
                            {application.status}
                        </span>
                        {job.workType && (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
                                {job.workType}
                            </span>
                        )}
                    </div>
                </div>

                {/* Right actions */}
                <div className="flex flex-shrink-0 gap-2 self-start sm:self-center">
                    <button
                        type="button"
                        onClick={() => onView(application)}
                        className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
                        aria-label="View application details"
                    >
                        <Eye size={16} />
                        <span className="hidden sm:inline">View</span>
                    </button>

                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setShowStatusMenu(!showStatusMenu)}
                            className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
                            aria-label="Change application status"
                        >
                            <Badge size={16} />
                            <span className="hidden sm:inline">Status</span>
                        </button>

                        {showStatusMenu && (
                            <div className="absolute right-0 top-full z-20 mt-2 w-48 rounded-lg border border-white/10 bg-slate-950 py-2 shadow-xl">
                                {APPLICATION_STATUSES.map(status => (
                                    <button
                                        key={status.value}
                                        type="button"
                                        onClick={() => {
                                            onUpdate(application.id, status.value);
                                            setShowStatusMenu(false);
                                        }}
                                        disabled={loading}
                                        className={`w-full px-4 py-2 text-left text-sm font-medium transition ${
                                            application.status === status.value
                                                ? 'bg-white/10 text-white'
                                                : 'text-slate-300 hover:bg-white/5 hover:text-white'
                                        } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    >
                                        {status.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            if (window.confirm('Are you sure you want to withdraw this application?')) {
                                onDelete(application.id);
                            }
                        }}
                        disabled={isDeleting || loading}
                        className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/20 hover:text-red-200 disabled:opacity-50"
                        aria-label="Delete application"
                    >
                        {isDeleting ? (
                            <Loader2 size={16} className="animate-spin" />
                        ) : (
                            <Trash2 size={16} />
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

const MyApplicationsPage: React.FC = () => {
    const navigate = useNavigate();
    const [applications, setApplications] = React.useState<JobApplication[]>([]);
    const [filteredApplications, setFilteredApplications] = React.useState<JobApplication[]>([]);
    const [loading, setLoading] = React.useState(true);
    const [updating, setUpdating] = React.useState<string | null>(null);
    const [statusFilter, setStatusFilter] = React.useState('all');

    React.useEffect(() => {
        document.title = 'My Applications - Lumina';

        const loadApplications = async () => {
            setLoading(true);
            try {
                const apps = await jobService.getMyApplications();
                setApplications(apps);
                setFilteredApplications(apps);
            } catch (error) {
                console.error('Failed to load applications:', error);
                toast.error('Could not load your applications.');
            } finally {
                setLoading(false);
            }
        };

        loadApplications();
    }, []);

    // Filter applications by status
    React.useEffect(() => {
        if (statusFilter === 'all') {
            setFilteredApplications(applications);
        } else {
            setFilteredApplications(applications.filter(app => app.status === statusFilter));
        }
    }, [applications, statusFilter]);

    const handleUpdateStatus = async (applicationId: string, newStatus: string) => {
        setUpdating(applicationId);
        try {
            const payload: UpdateApplicationStatusPayload = { status: newStatus };
            await jobService.updateApplicationStatus(applicationId, payload);

            setApplications(apps =>
                apps.map(app =>
                    app.id === applicationId ? { ...app, status: newStatus } : app
                )
            );
            toast.success(`Application status updated to ${newStatus}`);
        } catch (error: any) {
            console.error('Failed to update status:', error);
            toast.error(error?.response?.data?.message || 'Could not update status.');
        } finally {
            setUpdating(null);
        }
    };

    const handleDeleteApplication = async (applicationId: string) => {
        try {
            await jobService.deleteApplication(applicationId);
            setApplications(apps => apps.filter(app => app.id !== applicationId));
            toast.success('Application withdrawn successfully.');
        } catch (error: any) {
            console.error('Failed to delete application:', error);
            toast.error(error?.response?.data?.message || 'Could not withdraw application.');
        }
    };

    const handleViewDetails = (application: JobApplication) => {
        navigate('/dashboard', { state: { application, fromMyApplications: true } });
    };

    const statusCounts = React.useMemo(() => {
        const counts = { all: applications.length };
        applications.forEach(app => {
            counts[app.status as keyof typeof counts] = (counts[app.status as keyof typeof counts] || 0) + 1;
        });
        return counts;
    }, [applications]);

    return (
        <div className="min-h-screen bg-[#050712] text-white selection:bg-blue-400/30">
            <div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.16),transparent_34%),radial-gradient(circle_at_80%_10%,rgba(217,70,239,0.12),transparent_30%),linear-gradient(180deg,#050712_0%,#080a16_44%,#030409_100%)]" />

            <AppHeader />

            <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                <div className="mb-8">
                    <button
                        type="button"
                        onClick={() => navigate('/dashboard')}
                        className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 transition hover:text-slate-200 mb-4"
                    >
                        <ArrowLeft size={16} />
                        Back
                    </button>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <h1 className="text-3xl font-bold">My Applications</h1>
                            <p className="text-slate-400 mt-1">
                                {applications.length} application{applications.length !== 1 ? 's' : ''} total
                            </p>
                        </div>
                    </div>
                </div>

                {/* Status Filter */}
                <div className="mb-6 flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setStatusFilter('all')}
                        className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                            statusFilter === 'all'
                                ? 'bg-blue-500 text-white'
                                : 'border border-white/10 text-slate-300 hover:border-white/20'
                        }`}
                    >
                        All ({statusCounts.all})
                    </button>
                    {APPLICATION_STATUSES.map(status => (
                        <button
                            key={status.value}
                            type="button"
                            onClick={() => setStatusFilter(status.value)}
                            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                                statusFilter === status.value
                                    ? 'bg-blue-500 text-white'
                                    : 'border border-white/10 text-slate-300 hover:border-white/20'
                            }`}
                        >
                            {status.label} ({statusCounts[status.value as keyof typeof statusCounts] || 0})
                        </button>
                    ))}
                </div>

                {/* Applications List */}
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-12">
                        <Loader2 className="mb-4 animate-spin text-blue-400" size={32} />
                        <p className="text-slate-400">Loading your applications...</p>
                    </div>
                ) : filteredApplications.length === 0 ? (
                    <div className="rounded-lg border border-white/10 bg-slate-900/50 p-8 text-center">
                        <Briefcase className="mx-auto mb-4 text-slate-500" size={32} />
                        <p className="text-slate-400">
                            {applications.length === 0
                                ? 'You haven\'t applied to any jobs yet. Start exploring!'
                                : `No applications with status "${statusFilter}"`}
                        </p>
                        {applications.length === 0 && (
                            <Button
                                onClick={() => navigate('/jobs')}
                                className="mt-4"
                            >
                                Browse Jobs
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="space-y-3">
                        {filteredApplications.map(application => (
                            <ApplicationCard
                                key={application.id}
                                application={application}
                                onUpdate={handleUpdateStatus}
                                onDelete={handleDeleteApplication}
                                onView={handleViewDetails}
                                loading={updating === application.id}
                            />
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};

export default MyApplicationsPage;
