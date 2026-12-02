import { useId, useState } from 'react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import Avatar from './Avatar';

export interface PickableUser {
    name: string;
    email: string;
}

interface Props {
    /** The field the chosen email is sent as. */
    name: string;
    /** Who can be picked; anyone else can still be typed in by email. */
    users: PickableUser[];
    placeholder: string;
    label: string;
    invalid?: boolean;
}

/** How many suggestions show at once, so a large team doesn't fill the screen. */
const SHOWN = 6;

/** An email field that suggests people by name or email as you type, and fills in the one you pick. */
export default function UserPicker({ name, users, placeholder, label, invalid }: Props) {
    const t = useTrans();
    const listId = useId();
    const [value, setValue] = useState('');
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);

    const term = value.trim().toLowerCase();
    const matches = users.filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(term)).slice(0, SHOWN);
    const showing = open && matches.length > 0 && !users.some((user) => user.email === value);

    const pick = (user: PickableUser) => {
        setValue(user.email);
        setOpen(false);
    };

    return (
        <div className="relative">
            <input
                type="email"
                name={name}
                required
                autoComplete="off"
                role="combobox"
                aria-label={label}
                aria-expanded={showing}
                aria-controls={showing ? listId : undefined}
                aria-activedescendant={showing ? `${listId}-${active}` : undefined}
                aria-autocomplete="list"
                aria-invalid={invalid || undefined}
                placeholder={placeholder}
                value={value}
                onChange={(event) => {
                    setValue(event.target.value);
                    setActive(0);
                    setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onBlur={() => setOpen(false)}
                onKeyDown={(event) => {
                    if (!showing) {
                        if (event.key === 'ArrowDown') setOpen(true);
                        return;
                    }
                    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                        event.preventDefault();
                        const step = event.key === 'ArrowDown' ? 1 : -1;
                        setActive((index) => (index + step + matches.length) % matches.length);
                    } else if (event.key === 'Enter') {
                        event.preventDefault();
                        pick(matches[active]);
                    } else if (event.key === 'Escape') {
                        setOpen(false);
                    }
                }}
                className={ui.input}
            />

            {showing && (
                <ul
                    id={listId}
                    role="listbox"
                    aria-label={t('Suggestions')}
                    className="absolute inset-x-0 top-full z-50 mt-1.5 max-h-72 animate-menu-in overflow-y-auto rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg shadow-neutral-950/10 motion-reduce:animate-none"
                >
                    {matches.map((user, index) => (
                        <li
                            key={user.email}
                            id={`${listId}-${index}`}
                            role="option"
                            aria-selected={index === active}
                            // Keeps focus in the field, so the blur doesn't close the list before the pick lands.
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => pick(user)}
                            onMouseEnter={() => setActive(index)}
                            className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm ${
                                index === active ? 'bg-neutral-100' : ''
                            }`}
                        >
                            <Avatar name={user.name} size="xs" />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium text-neutral-900">{user.name}</span>
                                <span className="block truncate text-xs text-neutral-500">{user.email}</span>
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
