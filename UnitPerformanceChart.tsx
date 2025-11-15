
import React, { useEffect, useRef } from 'react';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

interface UnitPerformanceChartProps {
    data: { [key: string]: { target: number, actual: number } };
}

const UnitPerformanceChart: React.FC<UnitPerformanceChartProps> = ({ data }) => {
    const chartContainer = useRef<HTMLCanvasElement>(null);
    const chartInstance = useRef<Chart | null>(null);

    useEffect(() => {
        if (chartContainer.current) {
            if (chartInstance.current) {
                chartInstance.current.destroy();
            }
            const ctx = chartContainer.current.getContext('2d');
            if (ctx) {
                const labels = Object.keys(data);
                const targetData = labels.map(u => data[u].target);
                const actualData = labels.map(u => data[u].actual);

                chartInstance.current = new Chart(ctx, {
                    type: 'bar',
                    data: {
                        labels: labels,
                        datasets: [
                            {
                                label: 'Target (Rs)',
                                data: targetData,
                                backgroundColor: '#10a5e8', // Primary
                                barThickness: 20,
                            },
                            {
                                label: 'Actual (Rs)',
                                data: actualData,
                                backgroundColor: '#10b981', // Green
                                barThickness: 20,
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: {
                            x: {
                                stacked: false,
                            },
                            y: {
                                stacked: false,
                                beginAtZero: true,
                                ticks: {
                                    callback: function(value) {
                                        if (typeof value === 'number') {
                                           if (value >= 1000000) return value / 1000000 + 'M';
                                           if (value >= 1000) return value / 1000 + 'K';
                                        }
                                        return value;
                                    }
                                }
                            }
                        },
                         plugins: {
                            tooltip: {
                                callbacks: {
                                    label: function(context) {
                                        let label = context.dataset.label || '';
                                        if (label) {
                                            label += ': ';
                                        }
                                        if (context.parsed.y !== null) {
                                            label += new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(context.parsed.y);
                                        }
                                        return label;
                                    }
                                }
                            }
                        }
                    }
                });
            }
        }
        return () => {
            if (chartInstance.current) {
                chartInstance.current.destroy();
            }
        };
    }, [data]);

    return <canvas ref={chartContainer} />;
};

export default UnitPerformanceChart;
