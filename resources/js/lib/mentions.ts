import { createContext, useContext } from 'react';
import type { Role } from '../types/project';

/** A project member who can be mentioned as `@Full Name`. */
export interface Person {
    id: number;
    name: string;
    email: string;
    role: Role;
    /** Issues assigned to them that are still new or in progress. */
    open_issues: number;
}

const People = createContext<Person[]>([]);

/** Hands the project's members to every editor and markdown block under it. */
export const PeopleProvider = People.Provider;

export const usePeople = () => useContext(People);

/** Where a mention points, so the markdown renderer can tell it from an ordinary link. */
export const mentionHref = (id: number) => `#mention-${id}`;

export const isMentionHref = (href: string) => href.startsWith('#mention-');

/** The person a mention link points at, if they are still among the people given. */
export const personAt = (people: Person[], href: string) => people.find((person) => mentionHref(person.id) === href);

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The text that may come just before or after a mention, so `x@ann.dev` isn't one. */
const word = '\\p{L}\\p{N}_';

interface MdNode {
    type: string;
    value?: string;
    url?: string;
    children?: MdNode[];
}

/**
 * A remark plugin that turns `@Full Name` into a link the renderer draws as a mention, for the given
 * people. The server reads mentions the same way when it sends notifications.
 */
export function remarkMentions(people: Person[]) {
    const ids = new Map(people.map((person) => [person.name.toLowerCase(), person.id]));
    // Longest names first, so `@Ann Lee` wins over `@Ann`.
    const names = [...people].sort((a, b) => b.name.length - a.name.length).map((person) => escape(person.name));
    const pattern = names.length ? new RegExp(`(^|[^${word}@])@(${names.join('|')})(?![${word}])`, 'giu') : null;

    const split = (text: string): MdNode[] => {
        if (!pattern) return [{ type: 'text', value: text }];
        const nodes: MdNode[] = [];
        let last = 0;
        for (const match of text.matchAll(pattern)) {
            const at = (match.index ?? 0) + match[1].length;
            if (at > last) nodes.push({ type: 'text', value: text.slice(last, at) });
            const id = ids.get(match[2].toLowerCase());
            nodes.push({
                type: 'link',
                url: id === undefined ? '' : mentionHref(id),
                children: [{ type: 'text', value: `@${match[2]}` }],
            });
            last = at + match[2].length + 1;
        }
        if (last < text.length) nodes.push({ type: 'text', value: text.slice(last) });

        return nodes;
    };

    const walk = (node: MdNode) => {
        if (!node.children || node.type === 'link' || node.type === 'linkReference') return;
        node.children = node.children.flatMap((child) => {
            if (child.type === 'text' && child.value?.includes('@')) return split(child.value);
            walk(child);
            return [child];
        });
    };

    return () => (tree: MdNode) => walk(tree);
}
