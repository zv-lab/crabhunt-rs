export interface DiffLine {
    kind: 'same' | 'added' | 'removed';
    text: string;
}

/** Line-by-line changes from `before` to `after`, through their longest common sequence of lines. */
export function diffLines(before: string, after: string): DiffLine[] {
    const a = before.split('\n');
    const b = after.split('\n');
    // lengths[i][j] is the longest common run of a[i..] and b[j..].
    const lengths = Array.from({ length: a.length + 1 }, () => Array.from({ length: b.length + 1 }, () => 0));
    for (let i = a.length - 1; i >= 0; i--) {
        for (let j = b.length - 1; j >= 0; j--) {
            lengths[i][j] = a[i] === b[j] ? lengths[i + 1][j + 1] + 1 : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
        }
    }

    const lines: DiffLine[] = [];
    let i = 0;
    let j = 0;
    while (i < a.length && j < b.length) {
        if (a[i] === b[j]) {
            lines.push({ kind: 'same', text: a[i] });
            i++;
            j++;
        } else if (lengths[i + 1][j] >= lengths[i][j + 1]) {
            lines.push({ kind: 'removed', text: a[i++] });
        } else {
            lines.push({ kind: 'added', text: b[j++] });
        }
    }
    while (i < a.length) lines.push({ kind: 'removed', text: a[i++] });
    while (j < b.length) lines.push({ kind: 'added', text: b[j++] });

    return lines;
}
