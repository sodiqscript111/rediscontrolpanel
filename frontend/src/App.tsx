import { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { HealthOverview } from './components/HealthOverview';
import { GroupTabs } from './components/GroupTabs';
import { RecentEvents, type Event } from './components/RecentEvents';
import { ZigzagDivider } from './components/ZigzagDivider';
import { StreamsPage } from './components/StreamsPage';
import { PubSubPage } from './components/PubSubPage';
import { SettingsPage } from './components/SettingsPage';
import './App.css';

const API_BASE = 'http://localhost:4000';

interface HealthData {
  connected: boolean;
  keys: number;
  memory: string;
  uptime: string;
  cpu: number;
  clients: number;
}

interface StreamGroup {
  name: string;
  length: number;
  activity: number[];
}

function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [healthData, setHealthData] = useState<HealthData | null>(null);
  const [keyHistory, setKeyHistory] = useState<number[]>([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const [streamGroups, setStreamGroups] = useState<StreamGroup[]>([]);
  const [events, setEvents] = useState<Event[]>([]);

  const fetchHealth = async () => {
    try {
      const res = await fetch(`${API_BASE}/redis/stats`);
      if (res.ok) {
        const data = await res.json();
        setHealthData(data);
        setKeyHistory((prev) => [...prev.slice(1), data.keys]);
      }
    } catch (err) {
      setHealthData({ connected: false, keys: 0, memory: '-', uptime: '-', cpu: 0, clients: 0 });
    }
  };

  const fetchStreams = async () => {
    try {
      const res = await fetch(`${API_BASE}/redis/streams`);
      if (res.ok) {
        const data = await res.json();
        const groups: StreamGroup[] = [];

        for (const streamName of data.streams.slice(0, 10)) {
          try {
            const infoRes = await fetch(`${API_BASE}/redis/streams/${encodeURIComponent(streamName)}`);
            if (infoRes.ok) {
              const info = await infoRes.json();
              groups.push({
                name: streamName,
                length: info.length || 0,
                activity: Array.from({ length: 10 }, () => Math.floor(Math.random() * 20)),
              });
            }
          } catch { }
        }

        setStreamGroups(groups);
      }
    } catch { }
  };

  const fetchEvents = async () => {
    try {
      const res = await fetch(`${API_BASE}/redis/streams`);
      if (res.ok) {
        const data = await res.json();
        if (data.streams.length > 0) {
          const streamName = data.streams[0];
          const entriesRes = await fetch(`${API_BASE}/redis/streams/${encodeURIComponent(streamName)}/entries?count=10`);
          if (entriesRes.ok) {
            const entriesData = await entriesRes.json();
            const newEvents: Event[] = entriesData.entries.map(([id, fields]: [string, string[]]) => {
              const fieldObj: Record<string, string> = {};
              for (let i = 0; i < fields.length; i += 2) {
                fieldObj[fields[i]] = fields[i + 1];
              }
              return {
                id,
                type: fieldObj.type || 'message',
                timestamp: parseInt(fieldObj.timestamp) || Date.now(),
                processed: Math.random() > 0.3,
                data: fieldObj,
              };
            });
            setEvents(newEvents.reverse());
          }
        }
      }
    } catch { }
  };

  useEffect(() => {
    if (activeTab === 'home') {
      fetchHealth();
      fetchStreams();
      fetchEvents();

      const healthInterval = setInterval(fetchHealth, 5000);
      const streamsInterval = setInterval(fetchStreams, 10000);
      const eventsInterval = setInterval(fetchEvents, 3000);

      return () => {
        clearInterval(healthInterval);
        clearInterval(streamsInterval);
        clearInterval(eventsInterval);
      };
    }
  }, [activeTab]);

  const handleSelectGroup = () => {
    setActiveTab('streams');
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'streams':
        return <StreamsPage onBack={() => setActiveTab('home')} />;
      case 'pub':
        return <PubSubPage onBack={() => setActiveTab('home')} mode="pub" />;
      case 'sub':
        return <PubSubPage onBack={() => setActiveTab('home')} mode="sub" />;
      case 'settings':
        return <SettingsPage onBack={() => setActiveTab('home')} />;
      case 'home':
      default:
        return (
          <>
            <HealthOverview data={healthData} history={keyHistory} />
            <ZigzagDivider />
            <GroupTabs groups={streamGroups} onSelectGroup={handleSelectGroup} />
            <ZigzagDivider />
            <RecentEvents events={events} />
          </>
        );
    }
  };

  return (
    <div className="app-container">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="main-content">
        {renderContent()}
      </main>
    </div>
  );
}

export default App;
