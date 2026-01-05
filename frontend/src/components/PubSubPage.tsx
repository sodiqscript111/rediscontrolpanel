import { useState, useEffect } from 'react';
import { ZigzagDivider } from './ZigzagDivider';
import './PubSubPage.css';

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
        <div className="pubsub-page">
            {toast && (
                <div className={`toast toast-${toast.type}`}>
                    {toast.message}
                </div>
            )}

            <header className="page-header">
                <button className="btn btn-ghost" onClick={onBack}>
                    ← Back
                </button>
                <h1 className="page-title">
                    {mode === 'pub' ? 'Publish' : 'Subscribe'} - Pub/Sub Channels
                </h1>
            </header>

            <div className="pubsub-layout">
                <aside className="channel-list-panel">
                    <h2 className="section-title">Active Channels</h2>
                    <div className="channel-list">
                        {channels.map((ch) => (
                            <button
                                key={ch.name}
                                className={`channel-item ${selectedChannel === ch.name ? 'active' : ''}`}
                                onClick={() => setSelectedChannel(ch.name)}
                            >
                                <span className="channel-icon">📡</span>
                                <div className="channel-info">
                                    <span className="channel-name">{ch.name}</span>
                                    <span className="channel-subs">{ch.subscribers} subscribers</span>
                                </div>
                            </button>
                        ))}
                        {channels.length === 0 && (
                            <div className="no-channels">
                                <p>No active channels</p>
                                <p className="hint">Channels appear when subscribers connect</p>
                            </div>
                        )}
                    </div>

                    <div className="channel-input-section">
                        <input
                            type="text"
                            className="channel-input"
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

                <main className="pubsub-detail-panel">
                    {selectedChannel ? (
                        <>
                            <section className="section-card channel-info-card">
                                <h2 className="section-title">Channel: {selectedChannel}</h2>
                                <div className="channel-actions">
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
                                <section className="section-card messages-card">
                                    <h2 className="section-title">Live Messages</h2>
                                    <div className="messages-list">
                                        {messages.length === 0 ? (
                                            <div className="no-messages">
                                                <p>No messages yet</p>
                                                <p className="hint">Click "Start Listening" to capture live messages</p>
                                            </div>
                                        ) : (
                                            messages.map((msg, i) => (
                                                <div key={`${msg.timestamp}-${i}`} className="message-row">
                                                    <span className="message-time">{formatTime(msg.timestamp)}</span>
                                                    <span className="message-channel">{msg.channel}</span>
                                                    <span className="message-payload">{msg.payload}</span>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </section>
                            )}

                            {mode === 'pub' && (
                                <section className="section-card publish-card">
                                    <h2 className="section-title">Publish Message</h2>
                                    <div className="publish-form">
                                        <textarea
                                            className="publish-input"
                                            placeholder="Enter message to publish..."
                                            value={publishMessage}
                                            onChange={(e) => setPublishMessage(e.target.value)}
                                            rows={4}
                                        />
                                        <button
                                            className="btn btn-primary publish-btn"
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
                                            Publish Message
                                        </button>
                                    </div>
                                </section>
                            )}
                        </>
                    ) : (
                        <div className="no-selection">
                            <p>Select a channel or enter a channel name to {mode === 'pub' ? 'publish to' : 'subscribe to'}</p>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
