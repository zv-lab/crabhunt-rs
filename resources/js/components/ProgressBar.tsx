interface Segment {
    key: string;
    value: number;
    /** The segment's colour, such as a status dot's background. */
    className: string;
    /** Shown on hover, such as the status and how many issues have it. */
    title: string;
}

interface Props {
    /** Each part of the whole, in the order they line up from the left. */
    segments: Segment[];
    /** What the bar says, for screen readers. */
    label: string;
    className?: string;
}

/** A bar split into coloured parts by how much each one holds, such as issues by status. */
export default function ProgressBar({ segments, label, className = 'h-2' }: Props) {
    const total = segments.reduce((sum, segment) => sum + segment.value, 0);

    return (
        <div
            role="img"
            aria-label={label}
            className={`flex gap-0.5 overflow-hidden rounded-full bg-neutral-100 ${className}`}
        >
            {total > 0 &&
                segments.map(
                    (segment) =>
                        segment.value > 0 && (
                            <span
                                key={segment.key}
                                title={segment.title}
                                className={segment.className}
                                style={{ width: `${(segment.value / total) * 100}%` }}
                            />
                        ),
                )}
        </div>
    );
}
