import { useState } from 'react';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import './GroupTabs.css';

interface StreamGroup {
    name: string;
    length: number;
    activity: number[];
}

interface GroupTabsProps {
    groups: StreamGroup[];
    onSelectGroup: (name: string) => void;
}

export function GroupTabs({ groups, onSelectGroup }: GroupTabsProps) {
    const [startIndex, setStartIndex] = useState(0);
    const visibleCount = 3;

    const visibleGroups = groups.slice(startIndex, startIndex + visibleCount);
    const canGoBack = startIndex > 0;
    const canGoForward = startIndex + visibleCount < groups.length;

    const handlePrev = () => {
        if (canGoBack) setStartIndex(startIndex - 1);
    };

    const handleNext = () => {
        if (canGoForward) setStartIndex(startIndex + 1);
    };

    const renderMiniGraph = (activity: number[]) => {
        const data = activity.map((value, index) => ({ value, index }));

        return (
            <ResponsiveContainer width="100%" height="100%" className="mini-graph">
                <AreaChart data={data} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                    <defs>
                        <linearGradient id="colorActivity" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#c0c0c0" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#c0c0c0" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <Area
                        type="monotone"
                        dataKey="value"
                        stroke="#c0c0c0"
                        strokeWidth={1.5}
                        fill="url(#colorActivity)"
                        isAnimationActive={false}
                    />
                </AreaChart>
            </ResponsiveContainer>
        );
    };

    return (
        <section className="section-card group-tabs-section">
            <h2 className="section-title">Stream Groups</h2>

            <div className="group-tabs-container">
                <button
                    className="nav-arrow prev"
                    onClick={handlePrev}
                    disabled={!canGoBack}
                >
                    ‹
                </button>

                <div className="group-tabs">
                    {visibleGroups.map((group) => (
                        <button
                            key={group.name}
                            className="group-tab"
                            onClick={() => onSelectGroup(group.name)}
                        >
                            <div className="group-info">
                                <span className="group-name">{group.name}</span>
                                <span className="group-length">{group.length} entries</span>
                            </div>
                            <div className="mini-graph-container">
                                {renderMiniGraph(group.activity)}
                            </div>
                        </button>
                    ))}

                    {visibleGroups.length === 0 && (
                        <div className="no-groups">No stream groups found</div>
                    )}
                </div>

                <button
                    className="nav-arrow next"
                    onClick={handleNext}
                    disabled={!canGoForward}
                >
                    ›
                </button>
            </div>
        </section>
    );
}
