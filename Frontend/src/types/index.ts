export interface PersonalInfo {
    fullName: string;
    email: string;
    phone: string;
    linkedin?: string;
    links?: string[];
}

export interface Experience {
    title: string;
    company: string;
    duration: string;
    description: string;
}

export interface Education {
    school: string;
    degree: string;
    year: string;
}

export interface Project {
    name: string;
    tech: string;
    description: string;
}

export interface Certification {
    name: string;
    issuer: string;
    year: string;
}

export interface ResumeData {
    personalInfo: PersonalInfo;
    summary: string;
    experience: Experience[];
    skills: string[];
    projects: Project[];
    education: Education[];
    certifications: Certification[];
}

export interface Resume {
    id: number | string;
    title: string;
    content: ResumeData;
    updatedAt: string;
    createdAt?: string;
    fileUrl?: string;
    publicId?: string;
    template?: string;
}

export interface User {
    id: string | number;
    name: string;
    email: string;
    avatar?: string;
    plan?: 'Free' | 'Pro';
    resumes?: number;
    spent?: number;
    lastActive?: string;
    status?: 'Active' | 'Banned';
}

export interface Template {
    id: string;
    name: string;
    thumbnail: string;
    active: boolean;
    isPro: boolean;
}

export interface ContentBlock {
    id: string;
    section: string;
    key: string;
    value: string;
    lastUpdated: string;
}

export interface JobCard {
    id: string;
    applicationId?: string;
    jobId?: string;
    company: string;
    companyLogo?: string;
    role: string;
    date: Date;
    salary?: string;
    location?: string;
    type?: string;
    source?: string;
    jobUrl?: string;
    linkedResumeId?: string | number;
    externalResume?: {
        name: string;
        data: string; // Base64 Data URI
    };
    resumeTitle?: string;
    coverNote?: string;
    skills?: string[];
    notes?: string;
    description?: string;
    reflection?: string;
    rejectionRound?: string;
    rejectionReason?: string;
    history?: {
        status: string;
        date: string;
        type?: 'status_change' | 'note_added' | 'manual';
    }[];
    recruiter?: {
        name?: string;
        email?: string;
        linkedin?: string;
        phone?: string;
    };
    tasks?: {
        id: string;
        text: string;
        completed: boolean;
    }[];
    upcomingRounds?: {
        id: string;
        type: 'aptitude' | 'technical' | 'interview' | 'screening' | 'other';
        scheduledDate: string; // ISO date string
        notes?: string;
    }[];
}

export interface BoardColumn {
    id: string;
    title: string;
    color: string;
    items: JobCard[];
}

export interface JobPosting {
    id: string;
    title: string;
    companyName: string;
    companyLogo?: string;
    salary?: string;
    experience?: string;
    experienceLevel?: string;
    location?: string;
    workType?: string;
    employmentType?: string;
    skills: string[];
    description: string;
    responsibilities: string[];
    requirements: string[];
    companyOverview?: string;
    isActive?: boolean;
    postedAt?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface JobApplication {
    id: string;
    userId: string;
    jobId: string;
    resumeId?: string | number | null;
    resumePath?: string | null;
    resumeTitle: string;
    coverNote?: string | null;
    portfolioLink?: string | null;
    githubLink?: string | null;
    linkedinLink?: string | null;
    status: 'Applied' | 'Screening' | 'Aptitude' | 'Technical' | 'Interview' | 'Offer' | 'Rejected' | 'Ghosted' | 'Withdrawn';
    appliedAt: string;
    statusHistory?: Array<{
        status: string;
        changedAt: string;
        notes?: string | null;
        metadata?: Record<string, any>;
    }>;
    notes?: string | null;
    Job?: JobPosting;
}
