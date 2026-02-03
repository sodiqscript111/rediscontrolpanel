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
        <aside className="fixed left-0 top-0 bottom-0 w-[200px] bg-surface border-r border-border flex flex-col z-50 md:w-[60px] sm:hidden">
            <div className="p-6 border-b border-border">
                <div className="flex items-center gap-2">
                    <span className="text-xl text-primary">◈</span>
                    <span className="text-sm font-semibold text-text md:hidden">Redis Panel</span>
                </div>
            </div>

            <nav className="flex-1 p-4 flex flex-col gap-1">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        className={`
                            flex items-center gap-2 px-4 py-2 border-0 rounded-full text-sm cursor-pointer transition-all duration-150 text-left
                            md:justify-center md:px-2
                            ${activeTab === tab.id
                                ? 'bg-primary text-background font-medium'
                                : 'bg-transparent text-secondary hover:bg-white/5 hover:text-text'
                            }
                        `}
                        onClick={() => onTabChange(tab.id)}
                    >
                        <span className="text-base w-5 text-center flex-shrink-0">{tab.icon}</span>
                        <span className="font-medium md:hidden">{tab.label}</span>
                    </button>
                ))}
            </nav>

            <div className="p-4 border-t border-border">
                <div className="flex items-center gap-2 md:justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                    <span className="text-xs text-muted md:hidden">Connected</span>
                </div>
            </div>
        </aside>
    );
}
