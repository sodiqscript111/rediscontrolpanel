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
        <section className="section-card w-full">
            <h2 className="section-title">Redis Health Overview</h2>

            <div className="grid grid-cols-[repeat(auto-fit,minmax(100px,1fr))] gap-4 mb-6 md:grid-cols-3 sm:grid-cols-2">
                <div className="bg-tertiary rounded-lg p-4 flex flex-col gap-1">
                    <span className="text-xs text-muted uppercase tracking-wider">Status</span>
                    <span className={`text-lg font-semibold ${data?.connected ? 'text-primary' : 'text-red-400'}`}>
                        {data?.connected ? '● Online' : '○ Offline'}
                    </span>
                </div>

                <div className="bg-tertiary rounded-lg p-4 flex flex-col gap-1">
                    <span className="text-xs text-muted uppercase tracking-wider">Keys</span>
                    <span className="text-lg font-semibold text-text">{data?.keys ?? '-'}</span>
                </div>

                <div className="bg-tertiary rounded-lg p-4 flex flex-col gap-1">
                    <span className="text-xs text-muted uppercase tracking-wider">Memory</span>
                    <span className="text-lg font-semibold text-text">{data?.memory ?? '-'}</span>
                </div>

                <div className="bg-tertiary rounded-lg p-4 flex flex-col gap-1">
                    <span className="text-xs text-muted uppercase tracking-wider">Uptime</span>
                    <span className="text-lg font-semibold text-text">{data?.uptime ?? '-'}</span>
                </div>

                <div className="bg-tertiary rounded-lg p-4 flex flex-col gap-1">
                    <span className="text-xs text-muted uppercase tracking-wider">Clients</span>
                    <span className="text-lg font-semibold text-text">{data?.clients ?? '-'}</span>
                </div>

                <div className="bg-tertiary rounded-lg p-4 flex flex-col gap-1">
                    <span className="text-xs text-muted uppercase tracking-wider">CPU</span>
                    <span className="text-lg font-semibold text-text">{data?.cpu ?? '-'}%</span>
                </div>
            </div>

            <div className="h-[200px] w-full md:h-[150px]">
                <Line data={chartData} options={chartOptions} />
            </div>
        </section>
    );
}
