import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Logo } from '../Logo';
import { Briefcase, ChevronRight, Plus, Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import UserProfileMenu from '../ui/UserProfileMenu';
import { startTour } from '../../utils/tourGuide';

interface AppHeaderProps {
    user: { name: string; email: string } | null;
}

const AppHeader: React.FC<AppHeaderProps> = ({ user }) => {
    const location = useLocation();
    const navigate = useNavigate();

    // Breadcrumbs logic
    const getBreadcrumbs = () => {
        const path = location.pathname;
        if (path === '/dashboard') return [{ label: 'Dashboard', path: '/dashboard', active: true }];
        if (path === '/job-details') return [
            { label: 'Dashboard', path: '/dashboard', active: false },
            { label: 'Job Details', path: '/job-details', active: true }
        ];
        if (path === '/profile') return [
            { label: 'Dashboard', path: '/dashboard', active: false },
            { label: 'Account Profile', path: '/profile', active: true }
        ];
        if (path.startsWith('/editor')) return [
            { label: 'Dashboard', path: '/dashboard', active: false },
            { label: 'Editor', path: path, active: true }
        ];
        if (path === '/generate') return [
            { label: 'Dashboard', path: '/dashboard', active: false },
            { label: 'Generate Resume', path: '/generate', active: true }
        ];
        return [];
    };

    const breadcrumbs = getBreadcrumbs();

    return (
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">

                {/* Left: Logo & Breadcrumbs */}
                <div className="flex items-center gap-4">
                    <Link id="app-logo" to="/" className="flex items-center gap-2 group">
                        <Logo size={28} />
                        <span className="font-bold text-xl tracking-tight text-gray-900 group-hover:text-blue-600 transition-colors hidden sm:block">Lumina</span>
                    </Link>

                    {/* Divider */}
                    <div className="h-5 w-[1px] bg-gray-200 rotate-12 hidden sm:block"></div>

                    {/* Breadcrumbs */}
                    <nav className="hidden sm:flex items-center gap-2 text-sm">
                        {breadcrumbs.map((crumb, index) => (
                            <React.Fragment key={crumb.path}>
                                {index > 0 && <ChevronRight size={14} className="text-gray-400" />}
                                <Link
                                    to={crumb.path}
                                    className={`font-medium transition-colors ${crumb.active
                                        ? 'text-gray-900 cursor-default'
                                        : 'text-gray-500 hover:text-gray-800'
                                        }`}
                                    onClick={e => crumb.active && e.preventDefault()}
                                >
                                    {crumb.label}
                                </Link>
                            </React.Fragment>
                        ))}
                    </nav>
                </div>

                {/* Right: Actions & Profile */}
                <div className="flex items-center gap-2 sm:gap-3">

                    {/* New Application and AI Resume Buttons */}
                    <button
                        type="button"
                        id="browse-jobs-btn"
                        onClick={() => navigate('/jobs')}
                        className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-blue-100 bg-white px-3 text-xs font-bold tracking-wide text-blue-600 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 active:translate-y-0 active:shadow-sm sm:px-4"
                        aria-label="Browse Jobs"
                        title="Browse Jobs"
                    >
                        <Briefcase className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" />
                        <span>Browse Jobs</span>
                    </button>

                    {location.pathname !== '/job-details' && (
                        <button
                            type="button"
                            id="match-score-btn"
                            onClick={() => navigate('/generate?tab=match')}
                            className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-indigo-100 bg-white px-3 text-xs font-bold tracking-wide text-indigo-600 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 active:translate-y-0 active:shadow-sm sm:px-4"
                            aria-label="Match Score"
                            title="Match Score"
                        >
                            <Target className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" />
                            <span>Match Score</span>
                        </button>
                    )}

                    {location.pathname !== '/job-details' && (
                        <button
                            type="button"
                            id="create-new-resume-btn"
                            onClick={() => navigate('/generate')}
                            className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3 text-xs font-bold tracking-wide text-white shadow-lg shadow-blue-500/25 transition-all duration-300 hover:-translate-y-0.5 hover:from-blue-700 hover:to-indigo-700 hover:shadow-blue-500/40 active:translate-y-0 active:shadow-sm sm:px-4"
                        >
                            <Plus className="h-3.5 w-3.5 shrink-0 stroke-[3]" />
                            <span>New Application</span>
                        </button>
                    )}

                    <div id="user-profile-menu">
                        <UserProfileMenu user={user} />
                    </div>
                </div>
            </div>
        </header>
    );
};

export default AppHeader;
export { startTour };
