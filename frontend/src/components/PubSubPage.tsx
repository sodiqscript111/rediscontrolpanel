import { useState, useEffect } from 'react';
import { ZigzagDivider } from './ZigzagDivider';

const API_BASE = 'http://localhost:4000';

interface Channel {
    name: string;
    subscribers: number;
}

interface Message {
    channel: string;
    payload: string;
    timestamp: number;
}

interface PubSubPageProps {
    onBack: () => void;
    mode: 'pub' | 'sub';
}

export function PubSubPage({ onBack, mode }: PubSubPageProps) {
    const [channels, setChannels] = useState<Channel[]>([]);
    const [selectedChannel, setSelectedChannel] = useState<string | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [listening, setListening] = useState(false);
    const [publishMessage, setPublishMessage] = useState('');
    const [newChannelName, setNewChannelName] = useState('');
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    useEffect(() => {
        fetchChannels();
        const interval = setInterval(fetchChannels, 5000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (toast) {
            const timer = setTimeout(() => setToast(null), 3000);
            return () => clearTimeout(timer);
        }
    }, [toast]);

    const showToast = (message: string, type: 'success' | 'error') => {
        setToast({ message, type });
    };

    const fetchChannels = async () => {
        try {
            const res = await fetch(`${API_BASE}/redis/pubsub/channels`);
            if (res.ok) {
                const data = await res.json();
                setChannels(data.channels || []);
            }
        } catch { }
    };

    const listenToChannel = async (channel: string) => {
        if (listening) return;

        setListening(true);
        setSelectedChannel(channel);

        try {
            const res = await fetch(
                `${API_BASE}/redis/pubsub/channels/${encodeURIComponent(channel)}/listen?timeout=5000`
            );
            if (res.ok) {
                const data = await res.json();
                if (data.messages && data.messages.length > 0) {
                    setMessages((prev) => [...data.messages, ...prev].slice(0, 50));
                }
            }
        } catch { }

        setListening(false);
    };

    const startListening = () => {
        if (!selectedChannel) return;

        const listen = async () => {
            await listenToChannel(selectedChannel);
            if (selectedChannel) {
                setTimeout(listen, 100);
            }
        };
        listen();
    };

    const formatTime = (ts: number) => {
        return new Date(ts).toLocaleTimeString();
    };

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
                <h1 className="text-xl font-semibold text-text">
                    {mode === 'pub' ? 'Publish' : 'Subscribe'} - Pub/Sub Channels
                </h1>
            </header>

            <div className="flex gap-6 flex-1 min-h-0 md:flex-col">
                <aside className="w-[260px] flex-shrink-0 bg-surface border border-border rounded-xl p-4 flex flex-col md:w-full md:max-h-[200px]">
                    <h2 className="section-title">Active Channels</h2>
                    <div className="flex-1 overflow-y-auto flex flex-col gap-1 mb-4">
                        {channels.map((ch) => (
                            <button
                                key={ch.name}
                                className={`flex items-center gap-2 px-4 py-2 border-0 rounded-lg text-sm cursor-pointer transition-all text-left ${selectedChannel === ch.name ? 'bg-primary text-background' : 'bg-transparent text-secondary hover:bg-white/5 hover:text-text'}`}
                                onClick={() => setSelectedChannel(ch.name)}
                            >
                                <span className="text-base">📡</span>
                                <div className="flex flex-col min-w-0">
                                    <span className="font-medium whitespace-nowrap overflow-hidden text-ellipsis">{ch.name}</span>
                                    <span className="text-xs opacity-70">{ch.subscribers} subscribers</span>
                                </div>
                            </button>
                        ))}
                        {channels.length === 0 && (
                            <div className="p-6 text-center text-muted">
                                <p>No active channels</p>
                                <p className="text-xs mt-1 opacity-70">Channels appear when subscribers connect</p>
                            </div>
                        )}
                    </div>

                    <div className="flex gap-1 pt-4 border-t border-border">
                        <input
                            type="text"
                            className="flex-1 px-2 py-1 bg-tertiary border border-border rounded text-text text-sm placeholder:text-muted focus:outline-none focus:border-primary"
                            placeholder="Enter channel name..."
                            value={newChannelName}
                            onChange={(e) => setNewChannelName(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && newChannelName) {
                                    setSelectedChannel(newChannelName);
                                    setNewChannelName('');
                                }
                            }}
                        />
                        <button
                            className="btn btn-primary"
                            onClick={() => {
                                if (newChannelName) {
                                    setSelectedChannel(newChannelName);
                                    setNewChannelName('');
                                }
                            }}
                        >
                            Select
                        </button>
                    </div>
                </aside>

                <main className="flex-1 flex flex-col gap-4 min-w-0 overflow-y-auto">
                    {selectedChannel ? (
                        <>
                            <section className="section-card flex-shrink-0 flex items-center justify-between">
                                <h2 className="section-title !mb-0">Channel: {selectedChannel}</h2>
                                <div className="flex gap-2">
                                    {mode === 'sub' && (
                                        <button
                                            className={`btn ${listening ? 'btn-ghost' : 'btn-primary'}`}
                                            onClick={startListening}
                                            disabled={listening}
                                        >
                                            {listening ? '🔴 Listening...' : '▶ Start Listening'}
                                        </button>
                                    )}
                                </div>
                            </section>

                            <ZigzagDivider />

                            {mode === 'sub' && (
                                <section className="section-card flex-1 flex flex-col min-h-[200px]">
                                    <h2 className="section-title">Live Messages</h2>
                                    <div className="flex-1 overflow-y-auto flex flex-col gap-1">
                                        {messages.length === 0 ? (
                                            <div className="flex flex-col items-center justify-center p-8 text-muted text-center">
                                                <p>No messages yet</p>
                                                <p className="text-xs mt-1 opacity-70">Click "Start Listening" to capture live messages</p>
                                            </div>
                                        ) : (
                                            messages.map((msg, i) => (
                                                <div key={`${msg.timestamp}-${i}`} className="flex gap-4 px-4 py-2 bg-tertiary rounded text-sm animate-[fadeIn_0.3s_ease]">
                                                    <span className="w-20 flex-shrink-0 text-muted font-mono text-xs">{formatTime(msg.timestamp)}</span>
                                                    <span className="w-30 flex-shrink-0 text-primary font-medium whitespace-nowrap overflow-hidden text-ellipsis">{msg.channel}</span>
                                                    <span className="flex-1 text-text break-words">{msg.payload}</span>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </section>
                            )}

                            {mode === 'pub' && (
                                <section className="section-card flex-shrink-0">
                                    <h2 className="section-title">Publish Message</h2>
                                    <div className="flex flex-col gap-4">
                                        <textarea
                                            className="w-full px-4 py-3 bg-tertiary border border-border rounded-lg text-text text-sm resize-y placeholder:text-muted focus:outline-none focus:border-primary"
                                            placeholder="Enter message to publish..."
                                            value={publishMessage}
                                            onChange={(e) => setPublishMessage(e.target.value)}
                                            rows={4}
                                        />
                                        <button
                                            className="btn btn-primary self-end"
                                            onClick={async () => {
                                                if (!publishMessage.trim()) return;

                                                try {
                                                    const res = await fetch(`${API_BASE}/redis/pubsub/publish`, {
                                                        method: 'POST',
                                                        headers: { 'Content-Type': 'application/json' },
                                                        body: JSON.stringify({
                                                            channel: selectedChannel,
                                                            message: publishMessage
                                                        }),
                                                    });

                                                    if (res.ok) {
                                                        showToast('Message published successfully', 'success');
                                                        setPublishMessage('');
                                                    } else {
                                                        showToast('Failed to publish message', 'error');
                                                    }
                                                } catch {
                                                    showToast('Failed to publish message', 'error');
                                                }
                                            }}
                                        >
                                            📤 Publish Message
                                        </button>
                                    </div>
                                </section>
                            )}
                        </>
                    ) : (
                        <div className="flex items-center justify-center h-full text-muted text-sm">
                            ← Select a channel to get started
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
