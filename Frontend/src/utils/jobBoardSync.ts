import { BoardColumn, JobCard } from '../types';
import { INITIAL_COLUMNS } from './constants';
import { authService } from '../services/authService';

const getStorageKey = () => `jobColumns_${authService.getUserEmail() || 'guest'}`;

const normalizeColumns = (columns?: BoardColumn[] | null): BoardColumn[] => {
    const savedColumns = Array.isArray(columns) ? columns : [];

    const normalized = INITIAL_COLUMNS.map(column => {
        const saved = savedColumns.find(item => item.id === column.id);
        return {
            ...column,
            ...(saved || {}),
            items: Array.isArray(saved?.items) ? saved.items : []
        };
    });

    const knownIds = new Set(INITIAL_COLUMNS.map(column => column.id));
    const customColumns = savedColumns.filter(column => column?.id && !knownIds.has(column.id));

    return [...normalized, ...customColumns];
};

export const cacheBoard = (board: BoardColumn[]) => {
    localStorage.setItem(getStorageKey(), JSON.stringify(normalizeColumns(board)));
};

export const cacheAppliedJobCard = (card: JobCard) => {
    const saved = localStorage.getItem(getStorageKey());
    const columns = normalizeColumns(saved ? JSON.parse(saved) : null);

    const isSameCard = (item: JobCard) => {
        if (card.applicationId && item.applicationId === card.applicationId) return true;
        if (card.jobId && item.jobId === card.jobId) return true;
        return String(item.id) === String(card.id);
    };

    const nextColumns = columns.map(column => ({
        ...column,
        items: column.items.filter(item => !isSameCard(item))
    }));

    const appliedColumn = nextColumns.find(column => column.id === 'applied');
    if (appliedColumn) {
        appliedColumn.items = [card, ...appliedColumn.items];
    }

    cacheBoard(nextColumns);
};
