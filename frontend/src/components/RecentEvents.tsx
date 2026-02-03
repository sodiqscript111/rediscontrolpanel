// Re-adding interfaces
export interface Event {
    id: string;
    type: string;
    timestamp: number;
    processed: boolean;
    data: Record<string, string>;
}

interface RecentEventsProps {
    events: Event[];
}

export function RecentEvents({ events }: RecentEventsProps) {
    const formatTime = (ts: number) => {
        const date = new Date(ts);
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        });
    };

    return (
        <section className="section-card w-full">
            <h2 className="section-title">Recent Events</h2>

            <div className="flex flex-col gap-1 max-h-[300px] overflow-y-auto">
                {events.map((event) => (
                    <div key={event.id} className="flex items-center gap-4 bg-tertiary rounded-lg px-4 py-2 transition-colors hover:bg-white/5 md:flex-wrap">
                        <div className="flex-shrink-0">
                            <span className={`badge ${event.processed ? 'badge-success' : 'badge-pending'}`}>
                                {event.processed ? 'Processed' : 'Pending'}
                            </span>
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                            <span className="text-sm font-medium text-text">{event.type}</span>
                            <span className="text-xs text-muted font-mono whitespace-nowrap overflow-hidden text-ellipsis">{event.id}</span>
                        </div>

                        <div className="text-xs text-secondary font-mono flex-shrink-0 md:w-full md:text-right md:mt-1">
                            {formatTime(event.timestamp)}
                        </div>
                    </div>
                ))}

                {events.length === 0 && (
                    <div className="flex items-center justify-center text-muted text-sm p-8">No recent events</div>
                )}
            </div>
        </section>
    );
}
