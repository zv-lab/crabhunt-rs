import type { CSSProperties, ReactNode } from 'react';
import Avatar from './Avatar';

export interface ListedUser {
    key: string | number;
    name: string;
    /** A second line, such as the email. */
    detail?: string;
}

interface Props {
    /** Ties the list to the field that drives it; each option's id is `${id}-${index}`. */
    id: string;
    users: ListedUser[];
    /** The option the keyboard is on. */
    active: number;
    onActive: (index: number) => void;
    onPick: (index: number) => void;
    label: string;
    /** A quiet line under the list, such as a keyboard hint. */
    footer?: ReactNode;
    className?: string;
    style?: CSSProperties;
}

/**
 * A list of people to pick from, driven by a text field that keeps the focus: the field moves `active`
 * with the arrow keys and picks with Enter, the list follows the mouse.
 */
export default function UserList({ id, users, active, onActive, onPick, label, footer, className = '', style }: Props) {
    return (
        <div
            style={style}
            className={`z-50 animate-menu-in overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-lg shadow-neutral-950/10 motion-reduce:animate-none ${className}`}
        >
            <ul id={id} role="listbox" aria-label={label} className="max-h-72 overflow-y-auto p-1.5">
                {users.map((user, index) => (
                    <li
                        key={user.key}
                        id={`${id}-${index}`}
                        role="option"
                        aria-selected={index === active}
                        // Keeps the focus in the field, so its blur doesn't close the list before the pick lands.
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => onPick(index)}
                        onMouseEnter={() => onActive(index)}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors ${
                            index === active ? 'bg-brand-50' : ''
                        }`}
                    >
                        <Avatar name={user.name} size="sm" />
                        <span className="min-w-0 flex-1">
                            <span
                                className={`block truncate font-medium ${index === active ? 'text-brand-900' : 'text-neutral-900'}`}
                            >
                                {user.name}
                            </span>
                            {user.detail && (
                                <span className="block truncate text-xs text-neutral-500">{user.detail}</span>
                            )}
                        </span>
                    </li>
                ))}
            </ul>
            {footer && (
                <p className="border-t border-neutral-100 bg-neutral-50/70 px-3.5 py-2 text-[11px] text-neutral-500">
                    {footer}
                </p>
            )}
        </div>
    );
}
