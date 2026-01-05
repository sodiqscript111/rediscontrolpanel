import './Sidebar.css';

interface SidebarProps {
    activeTab: string;
    onTabChange: (tab: string) => void;
}

const tabs = [
    { id: 'home', label: 'Home', icon: '◉' },
    { id: 'streams', label: 'Streams', icon: '≡' },
    { id: 'pub', label: 'Pub', icon: '↑' },
    { id: 'sub', label: 'Sub', icon: '↓' },
    { id: 'settings', label: 'Settings', icon: '⚙' },
];

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
    return (
        <aside className="sidebar">
            <div className="sidebar-header">
                <div className="logo">
                    <span className="logo-icon">◈</span>
                    <span className="logo-text">Redis Panel</span>
                </div>
            </div>

            <nav className="sidebar-nav">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        className={`nav-item ${activeTab === tab.id ? 'active' : ''}`}
                        onClick={() => onTabChange(tab.id)}
                    >
                        <span className="nav-icon">{tab.icon}</span>
                        <span className="nav-label">{tab.label}</span>
                    </button>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div className="connection-status">
                    <span className="status-dot"></span>
                    <span className="status-text">Connected</span>
                </div>
            </div>
        </aside>
    );
}
