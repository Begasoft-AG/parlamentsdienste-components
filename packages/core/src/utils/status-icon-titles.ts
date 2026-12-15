import { PdStatus } from '../types';

export const statusIconTitles: Record<PdStatus, string> = {
    success: 'Status: Erfolgreich',
    warning: 'Status: Warnung',
    danger: 'Status: Kritisch',
    info: 'Status: Information',
    unset: 'Kein Status',
};
