import { useState } from 'react';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';

interface GroupTabsProps {
    groups: { name: string; consumers: number; pending: number; lastDelivered: string; activity: number[] }[];
    onSelectGroup: (groupName: string) => void;
}

export function StreamsPage({ }) {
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
            <ResponsiveContainer width="100%" height="100%" className="min-h-[100px] w-full">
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
        <section className="section-card w-full">
            <h2 className="section-title">Stream Groups</h2>

            <div className="flex items-center gap-2">
                <button
                    className="w-8 h-8 flex items-center justify-center bg-tertiary border border-border rounded-full text-secondary text-xl cursor-pointer transition-all flex-shrink-0 hover:enabled:bg-white/5 hover:enabled:text-text hover:enabled:border-muted disabled:opacity-30 disabled:cursor-not-allowed md:hidden"
                    onClick={handlePrev}
                    disabled={!canGoBack}
                >
                    ‹
                </button>

                <div className="flex-1 flex gap-4 overflow-hidden md:flex-col">
                    {visibleGroups.map((group) => (
                        <button
                            key={group.name}
                            className="flex-1 min-w-0 min-h-[240px] bg-tertiary border border-border rounded-lg p-4 cursor-pointer transition-all flex flex-col gap-2 text-left hover:bg-white/5 hover:border-primary hover:-translate-y-0.5"
                            onClick={() => onSelectGroup(group.name)}
                        >
                            <div className="flex flex-col gap-0.5">
                                <span className="text-sm font-semibold text-text whitespace-nowrap overflow-hidden text-ellipsis">{group.name}</span>
                                <span className="text-xs text-muted">{group.pending} pending</span>
                            </div>
                            <div className="flex-1 min-h-[100px] w-full">
                                {renderMiniGraph(group.activity)}
                            </div>
                        </button>
                    ))}

                    {visibleGroups.length === 0 && (
                        <div className="flex-1 flex items-center justify-center text-muted text-sm p-6">No stream groups found</div>
                    )}
                </div>

                <button
                    className="w-8 h-8 flex items-center justify-center bg-tertiary border border-border rounded-full text-secondary text-xl cursor-pointer transition-all flex-shrink-0 hover:enabled:bg-white/5 hover:enabled:text-text hover:enabled:border-muted disabled:opacity-30 disabled:cursor-not-allowed md:hidden"
                    onClick={handleNext}
                    disabled={!canGoForward}
                >
                    ›
                </button>
            </div>
        </section>
    );
}

