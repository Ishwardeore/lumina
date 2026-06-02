import axiosInstance from '../lib/axios';
import { BoardColumn, JobApplication, JobCard, JobPosting } from '../types';

export interface JobFilters {
    search?: string;
    location?: string;
    workType?: string;
    experienceLevel?: string;
    skill?: string;
}

export interface ApplyJobPayload {
    resumeId?: string | number;
    resumeFile?: File | null;
    coverNote?: string;
    portfolioLink?: string;
    githubLink?: string;
    linkedinLink?: string;
}

export interface ApplyJobResponse {
    message: string;
    application: JobApplication;
    trackerCard: JobCard;
    board: BoardColumn[];
}

export interface UpdateApplicationStatusPayload {
    status: string;
    notes?: string;
    metadata?: Record<string, any>;
}

export const jobService = {
    getJobs: async (filters: JobFilters = {}): Promise<JobPosting[]> => {
        const response = await axiosInstance.get('/jobs', { params: filters });
        return response.data.jobs || [];
    },

    getJob: async (id: string): Promise<JobPosting> => {
        const response = await axiosInstance.get(`/jobs/${id}`);
        return response.data.job;
    },

    checkAlreadyApplied: async (id: string): Promise<{ applied: boolean; application?: JobApplication }> => {
        const response = await axiosInstance.get(`/jobs/${id}/applied`);
        return response.data;
    },

    applyToJob: async (jobId: string, payload: ApplyJobPayload): Promise<ApplyJobResponse> => {
        const formData = new FormData();

        if (payload.resumeId) formData.append('resumeId', String(payload.resumeId));
        if (payload.resumeFile) formData.append('resume', payload.resumeFile);
        if (payload.coverNote) formData.append('coverNote', payload.coverNote);
        if (payload.portfolioLink) formData.append('portfolioLink', payload.portfolioLink);
        if (payload.githubLink) formData.append('githubLink', payload.githubLink);
        if (payload.linkedinLink) formData.append('linkedinLink', payload.linkedinLink);

        const response = await axiosInstance.post(`/jobs/${jobId}/apply`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });

        return response.data;
    },

    getMyApplications: async (): Promise<JobApplication[]> => {
        const response = await axiosInstance.get('/applications');
        return response.data.applications || [];
    },

    getApplicationDetails: async (applicationId: string): Promise<{ application: JobApplication }> => {
        const response = await axiosInstance.get(`/applications/${applicationId}`);
        return response.data;
    },

    updateApplicationStatus: async (
        applicationId: string,
        payload: UpdateApplicationStatusPayload
    ): Promise<{ message: string; application: JobApplication; statusHistory: any[] }> => {
        const response = await axiosInstance.patch(`/applications/${applicationId}`, payload);
        return response.data;
    },

    deleteApplication: async (applicationId: string): Promise<{ message: string }> => {
        const response = await axiosInstance.delete(`/applications/${applicationId}`);
        return response.data;
    }
};
