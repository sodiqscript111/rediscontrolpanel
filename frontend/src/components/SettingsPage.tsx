import { useState, useEffect } from 'react';
import { ZigzagDivider } from './ZigzagDivider';
import './SettingsPage.css';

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
        <div className="settings-page">
            {toast && (
                <div className={`toast toast-${toast.type}`}>
                    {toast.message}
                </div>
            )}

            <header className="page-header">
                <button className="btn btn-ghost" onClick={onBack}>
                    ← Back
                </button>
                <h1 className="page-title">Settings</h1>
            </header>

            <div className="settings-layout">
                <section className="section-card">
                    <div className="section-header">
                        <h2 className="section-title">Redis Connection</h2>
                        <div className="connection-indicator">
                            <span className={`status-dot ${connectionStatus}`}></span>
                            <span className="status-label">
                                {connectionStatus === 'connected' ? 'Connected' :
                                    connectionStatus === 'failed' ? 'Disconnected' : 'Unknown'}
                            </span>
                        </div>
                    </div>

                    <div className="form-grid">
                        <div className="form-group">
                            <label className="form-label">Host</label>
                            <input
                                type="text"
                                className="form-input"
                                value={redisConfig.host}
                                onChange={(e) => setRedisConfig({ ...redisConfig, host: e.target.value })}
                                placeholder="127.0.0.1"
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Port</label>
                            <input
                                type="number"
                                className="form-input"
                                value={redisConfig.port}
                                onChange={(e) => setRedisConfig({ ...redisConfig, port: parseInt(e.target.value) || 6379 })}
                                placeholder="6379"
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Password</label>
                            <input
                                type="password"
                                className="form-input"
                                value={redisConfig.password}
                                onChange={(e) => setRedisConfig({ ...redisConfig, password: e.target.value })}
                                placeholder="Optional"
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Database</label>
                            <input
                                type="number"
                                className="form-input"
                                value={redisConfig.db}
                                onChange={(e) => setRedisConfig({ ...redisConfig, db: parseInt(e.target.value) || 0 })}
                                min="0"
                                max="15"
                                placeholder="0"
                            />
                        </div>
                    </div>

                    <div className="form-actions">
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

                    <div className="form-grid">
                        <div className="form-group">
                            <label className="form-label">API Port</label>
                            <input
                                type="number"
                                className="form-input"
                                value={serverConfig.port}
                                onChange={(e) => setServerConfig({ ...serverConfig, port: parseInt(e.target.value) || 4000 })}
                                placeholder="4000"
                            />
                            <span className="form-hint">Requires server restart to take effect</span>
                        </div>
                    </div>
                </section>

                <div className="settings-footer">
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
