import { useState, useEffect } from 'react';
import { ZigzagDivider } from './ZigzagDivider';
import './StreamsPage.css';

const API_BASE = 'http://localhost:4000';

interface StreamInfo {
    name: string;
    length: number;
    groups: number;
    last_generated_id: string;
    first_entry: [string, string[]] | null;
    last_entry: [string, string[]] | null;
}

interface StreamEntry {
    id: string;
    fields: Record<string, string>;
}

interface StreamsPageProps {
    onBack: () => void;
}

export function StreamsPage({ onBack }: StreamsPageProps) {
    const [streams, setStreams] = useState<string[]>([]);
    const [selectedStream, setSelectedStream] = useState<string | null>(null);
    const [streamInfo, setStreamInfo] = useState<StreamInfo | null>(null);
    const [entries, setEntries] = useState<StreamEntry[]>([]);
    const [page, setPage] = useState(0);
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState<string>('all');
    const pageSize = 20;

    useEffect(() => {
        fetchStreams();
    }, []);

    useEffect(() => {
        if (selectedStream) {
            fetchStreamInfo(selectedStream);
            fetchEntries(selectedStream, 0);
        }
    }, [selectedStream]);

    useEffect(() => {
        if (toast) {
            const timer = setTimeout(() => setToast(null), 3000);
            return () => clearTimeout(timer);
        }
    }, [toast]);

    const showToast = (message: string, type: 'success' | 'error') => {
        setToast({ message, type });
    };

    const fetchStreams = async () => {
        try {
            const res = await fetch(`${API_BASE}/redis/streams`);
            if (res.ok) {
                const data = await res.json();
                setStreams(data.streams);
                if (data.streams.length > 0 && !selectedStream) {
                    setSelectedStream(data.streams[0]);
                }
            }
        } catch { }
    };

    const fetchStreamInfo = async (name: string) => {
        try {
            const res = await fetch(`${API_BASE}/redis/streams/${encodeURIComponent(name)}`);
            if (res.ok) {
                const data = await res.json();
                setStreamInfo({ name, ...data });
            }
        } catch { }
    };

    const fetchEntries = async (name: string, pageNum: number) => {
        setLoading(true);
        try {
            const res = await fetch(
                `${API_BASE}/redis/streams/${encodeURIComponent(name)}/entries?count=${pageSize}`
            );
            if (res.ok) {
                const data = await res.json();
                const parsed: StreamEntry[] = data.entries.map(([id, fields]: [string, string[]]) => {
                    const fieldObj: Record<string, string> = {};
                    for (let i = 0; i < fields.length; i += 2) {
                        fieldObj[fields[i]] = fields[i + 1];
                    }
                    return { id, fields: fieldObj };
                });
                setEntries(parsed);
                setPage(pageNum);
            }
        } catch { }
        setLoading(false);
    };

    const handleDeleteEntry = async (entryId: string) => {
        if (!selectedStream) return;
        if (!confirm(`Delete entry ${entryId}?`)) return;

        setActionLoading(entryId);
        try {
            const res = await fetch(
                `${API_BASE}/redis/streams/${encodeURIComponent(selectedStream)}/entries/${encodeURIComponent(entryId)}`,
                { method: 'DELETE' }
            );
            if (res.ok) {
                showToast('Entry deleted successfully', 'success');
                fetchEntries(selectedStream, page);
                fetchStreamInfo(selectedStream);
            } else {
                showToast('Failed to delete entry', 'error');
            }
        } catch {
            showToast('Failed to delete entry', 'error');
        }
        setActionLoading(null);
    };

    const handleDeleteStream = async () => {
        if (!selectedStream) return;
        if (!confirm(`Delete entire stream "${selectedStream}"? This cannot be undone.`)) return;

        setActionLoading('stream');
        try {
            const res = await fetch(
                `${API_BASE}/redis/streams/${encodeURIComponent(selectedStream)}`,
                { method: 'DELETE' }
            );
            if (res.ok) {
                showToast('Stream deleted successfully', 'success');
                setSelectedStream(null);
                setStreamInfo(null);
                setEntries([]);
                fetchStreams();
            } else {
                showToast('Failed to delete stream', 'error');
            }
        } catch {
            showToast('Failed to delete stream', 'error');
        }
        setActionLoading(null);
    };

    const handleRetryEntry = async (entryId: string) => {
        if (!selectedStream) return;

        const group = prompt('Enter consumer group name:');
        if (!group) return;

        setActionLoading(entryId);
        try {
            const res = await fetch(
                `${API_BASE}/redis/streams/${encodeURIComponent(selectedStream)}/retry`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ group, id: entryId }),
                }
            );
            if (res.ok) {
                showToast('Entry re-queued successfully', 'success');
                fetchEntries(selectedStream, page);
            } else {
                showToast('Failed to retry entry', 'error');
            }
        } catch {
            showToast('Failed to retry entry', 'error');
        }
        setActionLoading(null);
    };

    const formatTimestamp = (id: string) => {
        const ts = parseInt(id.split('-')[0]);
        return new Date(ts).toLocaleString();
    };

    const getEntryType = (entry: StreamEntry): string => {
        const fieldsStr = JSON.stringify(entry.fields).toLowerCase();
        if (fieldsStr.includes('error') || fieldsStr.includes('fail') || fieldsStr.includes('exception')) {
            return 'error';
        }
        if (fieldsStr.includes('warn')) {
            return 'warning';
        }
        if (fieldsStr.includes('success') || fieldsStr.includes('complete')) {
            return 'success';
        }
        return 'info';
    };

    const filteredEntries = entries.filter((entry) => {
        const matchesSearch = searchQuery === '' ||
            entry.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
            JSON.stringify(entry.fields).toLowerCase().includes(searchQuery.toLowerCase());

        const matchesType = typeFilter === 'all' || getEntryType(entry) === typeFilter;

        return matchesSearch && matchesType;
    });

    return (
        <div className="streams-page">
            {toast && (
                <div className={`toast toast-${toast.type}`}>
                    {toast.message}
                </div>
            )}

            <header className="page-header">
                <button className="btn btn-ghost" onClick={onBack}>
                    ← Back
                </button>
                <h1 className="page-title">Streams</h1>
            </header>

            <div className="streams-layout">
                <aside className="stream-list-panel">
                    <h2 className="section-title">Available Streams</h2>
                    <div className="stream-list">
                        {streams.map((name) => (
                            <button
                                key={name}
                                className={`stream-item ${selectedStream === name ? 'active' : ''}`}
                                onClick={() => setSelectedStream(name)}
                            >
                                <span className="stream-icon">≡</span>
                                <span className="stream-name">{name}</span>
                            </button>
                        ))}
                        {streams.length === 0 && (
                            <div className="no-streams">No streams found</div>
                        )}
                    </div>
                </aside>

                <main className="stream-detail-panel">
                    {streamInfo && (
                        <>
                            <section className="section-card stream-info-card">
                                <div className="stream-info-header">
                                    <h2 className="section-title">Stream Info: {streamInfo.name}</h2>
                                    <div className="stream-actions">
                                        <button
                                            className="btn btn-danger"
                                            onClick={handleDeleteStream}
                                            disabled={actionLoading === 'stream'}
                                        >
                                            {actionLoading === 'stream' ? 'Deleting...' : '🗑 Delete Stream'}
                                        </button>
                                    </div>
                                </div>
                                <div className="info-grid">
                                    <div className="info-item">
                                        <span className="info-label">Length</span>
                                        <span className="info-value">{streamInfo.length.toLocaleString()}</span>
                                    </div>
                                    <div className="info-item">
                                        <span className="info-label">Groups</span>
                                        <span className="info-value">{streamInfo.groups}</span>
                                    </div>
                                    <div className="info-item">
                                        <span className="info-label">Last ID</span>
                                        <span className="info-value mono">{streamInfo.last_generated_id}</span>
                                    </div>
                                </div>
                            </section>

                            <ZigzagDivider />

                            <section className="section-card entries-card">
                                <div className="entries-header">
                                    <h2 className="section-title">Entries</h2>
                                    <div className="pagination">
                                        <span className="page-info">
                                            Showing {entries.length} of {streamInfo.length.toLocaleString()}
                                        </span>
                                        <button
                                            className="btn btn-ghost"
                                            onClick={() => fetchEntries(selectedStream!, page - 1)}
                                            disabled={page === 0 || loading}
                                        >
                                            ‹ Prev
                                        </button>
                                        <button
                                            className="btn btn-ghost"
                                            onClick={() => fetchEntries(selectedStream!, page + 1)}
                                            disabled={entries.length < pageSize || loading}
                                        >
                                            Next ›
                                        </button>
                                    </div>
                                </div>

                                <div className="filter-bar">
                                    <input
                                        type="text"
                                        className="filter-search"
                                        placeholder="Search entries..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                    <div className="filter-types">
                                        {['all', 'error', 'warning', 'success', 'info'].map((type) => (
                                            <button
                                                key={type}
                                                className={`filter-btn ${typeFilter === type ? 'active' : ''} filter-${type}`}
                                                onClick={() => setTypeFilter(type)}
                                            >
                                                {type.charAt(0).toUpperCase() + type.slice(1)}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="entries-table">
                                    <div className="table-header">
                                        <span className="col-id">ID</span>
                                        <span className="col-time">Timestamp</span>
                                        <span className="col-fields">Fields</span>
                                        <span className="col-actions">Actions</span>
                                    </div>
                                    <div className="table-body">
                                        {loading ? (
                                            <div className="loading">Loading...</div>
                                        ) : (
                                            filteredEntries.map((entry) => (
                                                <div key={entry.id} className={`table-row row-${getEntryType(entry)}`}>
                                                    <span className="col-id mono">{entry.id}</span>
                                                    <span className="col-time">{formatTimestamp(entry.id)}</span>
                                                    <span className="col-fields">
                                                        {Object.entries(entry.fields).map(([k, v]) => (
                                                            <span key={k} className="field-tag">
                                                                <span className="field-key">{k}:</span>
                                                                <span className="field-value">{v}</span>
                                                            </span>
                                                        ))}
                                                    </span>
                                                    <span className="col-actions">
                                                        <button
                                                            className="action-btn action-retry"
                                                            onClick={() => handleRetryEntry(entry.id)}
                                                            disabled={actionLoading === entry.id}
                                                            title="Retry entry"
                                                        >
                                                            ↻
                                                        </button>
                                                        <button
                                                            className="action-btn action-delete"
                                                            onClick={() => handleDeleteEntry(entry.id)}
                                                            disabled={actionLoading === entry.id}
                                                            title="Delete entry"
                                                        >
                                                            ×
                                                        </button>
                                                    </span>
                                                </div>
                                            ))
                                        )}
                                        {!loading && filteredEntries.length === 0 && (
                                            <div className="no-entries">
                                                {searchQuery || typeFilter !== 'all' ? 'No matching entries' : 'No entries in this stream'}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </section>
                        </>
                    )}
                </main>
            </div>
        </div>
    );
}
