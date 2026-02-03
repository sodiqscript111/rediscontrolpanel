import { useState, useEffect } from 'react';
import { ZigzagDivider } from './ZigzagDivider';

const API_BASE = 'http://localhost:4000';

interface RedisConfig {
    host: string;
    port: number;
    password: string;
    db: number;
}

interface ServerConfig {
    port: number;
}

interface SettingsPageProps {
    onBack: () => void;
}

export function SettingsPage({ onBack }: SettingsPageProps) {
    const [redisConfig, setRedisConfig] = useState<RedisConfig>({
        host: '127.0.0.1',
        port: 6379,
        password: '',
        db: 0,
    });
    const [serverConfig, setServerConfig] = useState<ServerConfig>({
        port: 4000,
    });
    const [saving, setSaving] = useState(false);
    const [testing, setTesting] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [connectionStatus, setConnectionStatus] = useState<'unknown' | 'connected' | 'failed'>('unknown');

    useEffect(() => {
        fetchCurrentConfig();
        testConnection();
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

    const fetchCurrentConfig = async () => {
        try {
            const res = await fetch(`${API_BASE}/config`);
            if (res.ok) {
                const data = await res.json();
                if (data.redis) setRedisConfig(data.redis);
                if (data.server) setServerConfig(data.server);
            }
        } catch { }
    };

    const testConnection = async () => {
        setTesting(true);
        try {
            const res = await fetch(`${API_BASE}/redis/stats`);
            if (res.ok) {
                const data = await res.json();
                setConnectionStatus(data.connected ? 'connected' : 'failed');
            } else {
                setConnectionStatus('failed');
            }
        } catch {
            setConnectionStatus('failed');
        }
        setTesting(false);
    };

    const saveConfig = async () => {
        setSaving(true);
        try {
            const res = await fetch(`${API_BASE}/config`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ redis: redisConfig, server: serverConfig }),
            });
            if (res.ok) {
                showToast('Configuration saved successfully', 'success');
                testConnection();
            } else {
                showToast('Failed to save configuration', 'error');
            }
        } catch {
            showToast('Failed to save configuration', 'error');
        }
        setSaving(false);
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
                <h1 className="text-xl font-semibold text-text">Settings</h1>
            </header>

            <div className="flex flex-col gap-4 max-w-[600px]">
                <section className="section-card">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="section-title !mb-0">Redis Connection</h2>
                        <div className="flex items-center gap-1">
                            <span className={`w-2 h-2 rounded-full ${connectionStatus === 'connected' ? 'bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.5)]' : connectionStatus === 'failed' ? 'bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.5)]' : 'bg-muted'}`}></span>
                            <span className="text-xs text-muted">
                                {connectionStatus === 'connected' ? 'Connected' :
                                    connectionStatus === 'failed' ? 'Disconnected' : 'Unknown'}
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-1">
                        <div className="flex flex-col gap-1">
                            <label className="text-xs text-secondary uppercase tracking-wider">Host</label>
                            <input
                                type="text"
                                className="px-4 py-2 bg-tertiary border border-border rounded-lg text-text text-sm transition-colors placeholder:text-muted focus:outline-none focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed"
                                value={redisConfig.host}
                                onChange={(e) => setRedisConfig({ ...redisConfig, host: e.target.value })}
                                placeholder="127.0.0.1"
                            />
                        </div>

                        <div className="flex flex-col gap-1">
                            <label className="text-xs text-secondary uppercase tracking-wider">Port</label>
                            <input
                                type="number"
                                className="px-4 py-2 bg-tertiary border border-border rounded-lg text-text text-sm transition-colors placeholder:text-muted focus:outline-none focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed"
                                value={redisConfig.port}
                                onChange={(e) => setRedisConfig({ ...redisConfig, port: parseInt(e.target.value) || 6379 })}
                                placeholder="6379"
                            />
                        </div>

                        <div className="flex flex-col gap-1">
                            <label className="text-xs text-secondary uppercase tracking-wider">Password</label>
                            <input
                                type="password"
                                className="px-4 py-2 bg-tertiary border border-border rounded-lg text-text text-sm transition-colors placeholder:text-muted focus:outline-none focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed"
                                value={redisConfig.password}
                                onChange={(e) => setRedisConfig({ ...redisConfig, password: e.target.value })}
                                placeholder="Optional"
                            />
                        </div>

                        <div className="flex flex-col gap-1">
                            <label className="text-xs text-secondary uppercase tracking-wider">Database</label>
                            <input
                                type="number"
                                className="px-4 py-2 bg-tertiary border border-border rounded-lg text-text text-sm transition-colors placeholder:text-muted focus:outline-none focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed"
                                value={redisConfig.db}
                                onChange={(e) => setRedisConfig({ ...redisConfig, db: parseInt(e.target.value) || 0 })}
                                min="0"
                                max="15"
                                placeholder="0"
                            />
                        </div>
                    </div>

                    <div className="flex gap-2 mt-4 pt-4 border-t border-border">
                        <button
                            className="btn btn-ghost"
                            onClick={testConnection}
                            disabled={testing}
                        >
                            {testing ? 'Testing...' : 'Test Connection'}
                        </button>
                    </div>
                </section>

                <ZigzagDivider />

                <section className="section-card">
                    <h2 className="section-title">Server Settings</h2>

                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-1">
                        <div className="flex flex-col gap-1">
                            <label className="text-xs text-secondary uppercase tracking-wider">API Port</label>
                            <input
                                type="number"
                                className="px-4 py-2 bg-tertiary border border-border rounded-lg text-text text-sm transition-colors placeholder:text-muted focus:outline-none focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed"
                                value={serverConfig.port}
                                onChange={(e) => setServerConfig({ ...serverConfig, port: parseInt(e.target.value) || 4000 })}
                                placeholder="4000"
                            />
                            <span className="text-xs text-muted mt-1">Requires server restart to take effect</span>
                        </div>
                    </div>
                </section>

                <div className="flex justify-end pt-4">
                    <button
                        className="btn btn-primary"
                        onClick={saveConfig}
                        disabled={saving}
                    >
                        {saving ? 'Saving...' : 'Save Configuration'}
                    </button>
                </div>
            </div>
        </div>
    );
}
