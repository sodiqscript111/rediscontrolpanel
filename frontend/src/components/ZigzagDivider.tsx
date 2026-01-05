import './ZigzagDivider.css';

export function ZigzagDivider() {
    return (
        <svg className="zigzag-divider" viewBox="0 0 100 12" preserveAspectRatio="none">
            <path
                d="M0 6 L5 2 L10 6 L15 2 L20 6 L25 2 L30 6 L35 2 L40 6 L45 2 L50 6 L55 2 L60 6 L65 2 L70 6 L75 2 L80 6 L85 2 L90 6 L95 2 L100 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
            />
        </svg>
    );
}
