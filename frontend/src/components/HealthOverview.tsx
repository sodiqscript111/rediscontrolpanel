import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import './HealthOverview.css';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

interface HealthData {
    connected: boolean;
    keys: number;
    memory: string;
    uptime: string;
    cpu: number;
    clients: number;
}

interface HealthOverviewProps {
    data: HealthData | null;
    history: number[];
}

export function HealthOverview({ data, history }: HealthOverviewProps) {
    const chartData = {
        labels: history.map((_, i) => `${i * 10}s`),
        datasets: [
            {
                label: 'Keys',
                data: history,
                borderColor: '#c0c0c0',
                backgroundColor: 'rgba(192, 192, 192, 0.1)',
                fill: true,
                tension: 0.4,
                pointRadius: 0,
                borderWidth: 2,
            },
        ],
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: '#1a1a1a',
                titleColor: '#e8e8e8',
                bodyColor: '#999999',
                borderColor: '#2a2a2a',
                borderWidth: 1,
            },
        },
        scales: {
            x: {
                grid: { color: '#1a1a1a' },
                ticks: { color: '#666666', font: { size: 10 } },
            },
            y: {
                grid: { color: '#1a1a1a' },
                ticks: { color: '#666666', font: { size: 10 } },
            },
        },
    };

    return (
        <section className="section-card health-overview">
            <h2 className="section-title">Redis Health Overview</h2>

            <div className="health-grid">
                <div className="metric-card">
                    <span className="metric-label">Status</span>
                    <span className={`metric-value status ${data?.connected ? 'online' : 'offline'}`}>
                        {data?.connected ? '● Online' : '○ Offline'}
                    </span>
                </div>

                <div className="metric-card">
                    <span className="metric-label">Keys</span>
                    <span className="metric-value">{data?.keys ?? '-'}</span>
                </div>

                <div className="metric-card">
                    <span className="metric-label">Memory</span>
                    <span className="metric-value">{data?.memory ?? '-'}</span>
                </div>

                <div className="metric-card">
                    <span className="metric-label">Uptime</span>
                    <span className="metric-value">{data?.uptime ?? '-'}</span>
                </div>

                <div className="metric-card">
                    <span className="metric-label">Clients</span>
                    <span className="metric-value">{data?.clients ?? '-'}</span>
                </div>

                <div className="metric-card">
                    <span className="metric-label">CPU</span>
                    <span className="metric-value">{data?.cpu ?? '-'}%</span>
                </div>
            </div>

            <div className="chart-container">
                <Line data={chartData} options={chartOptions} />
            </div>
        </section>
    );
}
