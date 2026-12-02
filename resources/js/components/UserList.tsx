import type { CSSProperties } from 'react';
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
    className?: string;
    style?: CSSProperties;
}

/**
 * A list of people to pick from, driven by a text field that keeps the focus: the field moves `active`
 * with the arrow keys and picks with Enter, the list follows the mouse.
 */
export default function UserList({ id, users, active, onActive, onPick, label, className = '', style }: Props) {
    return (
        <ul
            id={id}
            role="listbox"
            aria-label={label}
            style={style}
            className={`z-50 max-h-72 animate-menu-in overflow-y-auto rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg shadow-neutral-950/10 motion-reduce:animate-none ${className}`}
        >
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
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm ${
                        index === active ? 'bg-neutral-100' : ''
                    }`}
                >
                    <Avatar name={user.name} size="xs" />
                    <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-neutral-900">{user.name}</span>
                        {user.detail && <span className="block truncate text-xs text-neutral-500">{user.detail}</span>}
                    </span>
                </li>
            ))}
        </ul>
    );
}
