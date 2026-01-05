import './RecentEvents.css';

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
        <section className="section-card recent-events">
            <h2 className="section-title">Recent Events</h2>

            <div className="events-list">
                {events.map((event) => (
                    <div key={event.id} className="event-row">
                        <div className="event-status">
                            <span className={`badge ${event.processed ? 'badge-success' : 'badge-pending'}`}>
                                {event.processed ? 'Processed' : 'Pending'}
                            </span>
                        </div>

                        <div className="event-info">
                            <span className="event-type">{event.type}</span>
                            <span className="event-id">{event.id}</span>
                        </div>

                        <div className="event-time">
                            {formatTime(event.timestamp)}
                        </div>
                    </div>
                ))}

                {events.length === 0 && (
                    <div className="no-events">No recent events</div>
                )}
            </div>
        </section>
    );
}
