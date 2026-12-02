import {
    CircleCheckBig,
    CirclePause,
    CirclePlay,
    CircleX,
    type LucideIcon,
    RotateCcw,
    ShieldCheck,
} from 'lucide-react';
import type { Status } from '../types/issue';
import { useTrans } from './i18n';

/** Moving back out of a done status reopens the issue, which needs a reason. */
export const reopens = (from: Status, to: Status) =>
    (from === 'resolved' || from === 'closed') && (to === 'new' || to === 'in_progress');

/** What each move along the workflow is called, the same on the issue page and the board. */
export function useMoveActions() {
    const t = useTrans();

    const actions: Record<string, { label: string; icon: LucideIcon }> = {
        'new:in_progress': { label: t('Start work'), icon: CirclePlay },
        'new:closed': { label: t('Close'), icon: CircleX },
        'in_progress:resolved': { label: t('Mark resolved'), icon: CircleCheckBig },
        'in_progress:new': { label: t('Stop work'), icon: CirclePause },
        'resolved:closed': { label: t('Confirm fix'), icon: ShieldCheck },
        'resolved:in_progress': { label: t('Reopen'), icon: RotateCcw },
        'closed:new': { label: t('Reopen'), icon: RotateCcw },
    };

    return (from: Status, to: Status) => actions[`${from}:${to}`];
}
