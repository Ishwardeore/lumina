import React from 'react';
import { Skeleton } from '@mui/material';

const JobCardSkeleton: React.FC = () => (
    <div className="min-h-[360px] rounded-2xl border border-white/10 bg-white/[0.055] p-5 backdrop-blur-xl">
        <div className="flex items-start gap-3">
            <Skeleton variant="rounded" width={52} height={52} sx={{ bgcolor: 'rgba(255,255,255,0.10)', borderRadius: '12px' }} />
            <div className="flex-1">
                <Skeleton width="75%" height={28} sx={{ bgcolor: 'rgba(255,255,255,0.10)' }} />
                <Skeleton width="45%" height={20} sx={{ bgcolor: 'rgba(255,255,255,0.08)' }} />
            </div>
        </div>
        <div className="mt-6 space-y-3">
            <Skeleton width="65%" height={20} sx={{ bgcolor: 'rgba(255,255,255,0.08)' }} />
            <Skeleton width="58%" height={20} sx={{ bgcolor: 'rgba(255,255,255,0.08)' }} />
            <Skeleton width="70%" height={20} sx={{ bgcolor: 'rgba(255,255,255,0.08)' }} />
            <Skeleton width="50%" height={20} sx={{ bgcolor: 'rgba(255,255,255,0.08)' }} />
        </div>
        <div className="mt-6">
            <Skeleton width="100%" height={78} sx={{ bgcolor: 'rgba(255,255,255,0.08)' }} />
        </div>
        <div className="mt-7">
            <Skeleton variant="rounded" width="100%" height={44} sx={{ bgcolor: 'rgba(255,255,255,0.12)', borderRadius: '12px' }} />
        </div>
    </div>
);

export default JobCardSkeleton;
