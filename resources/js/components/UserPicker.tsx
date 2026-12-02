import { useId, useState } from 'react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import UserList from './UserList';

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
                <UserList
                    id={listId}
                    label={t('Suggestions')}
                    users={matches.map((user) => ({ key: user.email, name: user.name, detail: user.email }))}
                    active={active}
                    onActive={setActive}
                    onPick={(index) => pick(matches[index])}
                    className="absolute inset-x-0 top-full mt-1.5"
                />
            )}
        </div>
    );
}
