import { useState, useEffect } from 'react';
import { ZigzagDivider } from './ZigzagDivider';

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
        <div className="flex flex-col h-full gap-6">
            {toast && (
                <div className={`toast ${toast.type === 'success' ? 'toast-success' : 'toast-error'}`}>
                    {toast.message}
                </div>
            )}

            <header className="flex items-center gap-4">
                <button className="btn btn-ghost" onClick={onBack}>
                    ← Back
                </button>
                <h1 className="text-xl font-semibold text-text">Streams</h1>
            </header>

            <div className="flex gap-6 flex-1 min-h-0 md:flex-col">
                <aside className="w-[220px] flex-shrink-0 bg-surface border border-border rounded-xl p-4 flex flex-col md:w-full md:max-h-[150px]">
                    <h2 className="section-title">Available Streams</h2>
                    <div className="flex-1 overflow-y-auto flex flex-col gap-1">
                        {streams.map((name) => (
                            <button
                                key={name}
                                className={`flex items-center gap-2 px-4 py-2 border-0 rounded-lg text-sm cursor-pointer transition-all hover:bg-white/5 hover:text-text text-left ${selectedStream === name ? 'bg-primary text-background' : 'bg-transparent text-secondary'}`}
                                onClick={() => setSelectedStream(name)}
                            >
                                <span className="text-base flex-shrink-0">≡</span>
                                <span className="whitespace-nowrap overflow-hidden text-ellipsis">{name}</span>
                            </button>
                        ))}
                        {streams.length === 0 && (
                            <div className="p-6 text-muted text-sm text-center">No streams found</div>
                        )}
                    </div>
                </aside>

                <main className="flex-1 flex flex-col gap-4 min-w-0 overflow-y-auto">
                    {streamInfo && (
                        <>
                            <section className="section-card flex-shrink-0">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="section-title !mb-0">Stream Info: {streamInfo.name}</h2>
                                    <div className="flex gap-2">
                                        <button
                                            className="btn btn-danger"
                                            onClick={handleDeleteStream}
                                            disabled={actionLoading === 'stream'}
                                        >
                                            {actionLoading === 'stream' ? 'Deleting...' : '🗑 Delete Stream'}
                                        </button>
                                    </div>
                                </div>
                                <div className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-4">
                                    <div className="bg-tertiary rounded-lg p-4 flex flex-col gap-1">
                                        <span className="text-xs text-muted uppercase tracking-wider">Length</span>
                                        <span className="text-lg font-semibold text-text">{streamInfo.length.toLocaleString()}</span>
                                    </div>
                                    <div className="bg-tertiary rounded-lg p-4 flex flex-col gap-1">
                                        <span className="text-xs text-muted uppercase tracking-wider">Groups</span>
                                        <span className="text-lg font-semibold text-text">{streamInfo.groups}</span>
                                    </div>
                                    <div className="bg-tertiary rounded-lg p-4 flex flex-col gap-1">
                                        <span className="text-xs text-muted uppercase tracking-wider">Last ID</span>
                                        <span className="font-mono text-xs break-all">{streamInfo.last_generated_id}</span>
                                    </div>
                                </div>
                            </section>

                            <ZigzagDivider />

                            <section className="section-card flex-1 flex flex-col min-h-0">
                                <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                                    <h2 className="section-title">Entries</h2>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-muted">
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

                                <div className="flex gap-4 mb-4 flex-wrap">
                                    <input
                                        type="text"
                                        className="flex-1 min-w-[200px] px-4 py-2 bg-tertiary border border-border rounded-lg text-text text-sm focus:outline-none focus:border-primary placeholder:text-muted"
                                        placeholder="Search entries..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                    <div className="flex gap-1 flex-wrap">
                                        {['all', 'info', 'success', 'warning', 'error'].map(type => (
                                            <button
                                                key={type}
                                                className={`px-3 py-1 bg-tertiary border border-border rounded-full text-secondary text-xs cursor-pointer transition-all hover:bg-white/5 hover:text-text ${typeFilter === type ? 'bg-primary text-background border-primary' : ''}`}
                                                onClick={() => setTypeFilter(type)}
                                            >
                                                {type.charAt(0).toUpperCase() + type.slice(1)}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex-1 overflow-y-auto flex flex-col gap-1 mt-2">
                                    <div className="flex gap-4 px-4 py-2 bg-tertiary rounded-sm text-xs text-muted uppercase tracking-wider flex-shrink-0 md:hidden">
                                        <div className="w-[180px] flex-shrink-0">ID</div>
                                        <div className="w-[160px] flex-shrink-0">Timestamp</div>
                                        <div className="flex-1">Fields</div>
                                        <div className="w-[80px] text-right">Actions</div>
                                    </div>

                                    <div className="flex-1 overflow-y-auto flex flex-col gap-1">
                                        {filteredEntries.map((entry) => {
                                            const type = getEntryType(entry);
                                            const rowConfig = {
                                                error: 'border-l-[3px] border-red-500',
                                                warning: 'border-l-[3px] border-yellow-500',
                                                success: 'border-l-[3px] border-green-500',
                                                info: 'border-l-[3px] border-blue-500',
                                            };
                                            const borderClass = rowConfig[type as keyof typeof rowConfig] || rowConfig.info;

                                            return (
                                                <div key={entry.id} className={`flex gap-4 p-2 bg-tertiary rounded text-sm transition-colors hover:bg-white/5 md:flex-col ${borderClass}`}>
                                                    <div className="w-[180px] flex-shrink-0 text-secondary font-mono md:w-full">{entry.id}</div>
                                                    <div className="w-[160px] flex-shrink-0 text-muted md:hidden">{new Date(parseInt(entry.id.split('-')[0])).toLocaleString()}</div>

                                                    <div className="flex-1 flex flex-wrap gap-1 min-w-0">
                                                        {Object.entries(entry.fields).map(([k, v]) => (
                                                            <div key={k} className="inline-flex items-center px-1.5 py-0.5 bg-green-500/10 rounded overflow-hidden max-w-full">
                                                                <span className="text-primary mr-1 text-xs">{k}:</span>
                                                                <span className="text-text truncate text-xs max-w-[150px]">{v}</span>
                                                            </div>
                                                        ))}
                                                    </div>

                                                    <div className="w-[80px] flex-shrink-0 flex gap-1 justify-end md:w-full">
                                                        <button
                                                            className="w-7 h-7 flex items-center justify-center bg-surface border border-border rounded text-secondary hover:bg-white/5 hover:text-blue-400 hover:border-blue-400 disabled:opacity-50 disabled:cursor-not-allowed"
                                                            title="Retry / Re-queue"
                                                            onClick={() => handleRetryEntry(entry.id)}
                                                            disabled={actionLoading === entry.id}
                                                        >
                                                            ↺
                                                        </button>
                                                        <button
                                                            className="w-7 h-7 flex items-center justify-center bg-surface border border-border rounded text-secondary hover:bg-white/5 hover:text-red-400 hover:border-red-400 disabled:opacity-50 disabled:cursor-not-allowed"
                                                            title="Delete Entry"
                                                            onClick={() => handleDeleteEntry(entry.id)}
                                                            disabled={actionLoading === entry.id}
                                                        >
                                                            ×
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        {filteredEntries.length === 0 && (
                                            <div className="flex items-center justify-center p-8 text-muted text-sm">No entries found</div>
                                        )}
                                    </div>
                                </div>
                            </section>
                        </>
                    )}

                    {!streamInfo && (
                        <div className="flex flex-col items-center justify-center h-full text-muted">
                            <div className="text-4xl mb-4 opacity-20">←</div>
                            <p>Select a stream to view details</p>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
