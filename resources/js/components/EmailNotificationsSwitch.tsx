import { router } from '@inertiajs/react';
import Switch from './Switch';

interface Props {
    enabled: boolean;
    /** The element that names the switch. */
    labelledBy: string;
}

/** Turns emailed copies of notifications on or off right away. */
export default function EmailNotificationsSwitch({ enabled, labelledBy }: Props) {
    return (
        <Switch
            checked={enabled}
            aria-labelledby={labelledBy}
            onChange={() =>
                router.put(
                    '/notification-settings',
                    { email_notifications: !enabled },
                    { preserveScroll: true, preserveState: true },
                )
            }
        />
    );
}
