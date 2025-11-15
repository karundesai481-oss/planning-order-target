import React, { useEffect, useRef } from "react";
import { Chart, registerables } from "chart.js";

Chart.register(...registerables);

interface BranchPerformanceChartProps {
    data: { [branch: string]: { target: number; actual: number } };
}

const BranchPerformanceChart: React.FC<BranchPerformanceChartProps> = ({ data }) => {
    const chartRef = useRef<HTMLCanvasElement>(null);
    const chartInstance = useRef<Chart | null>(null);

    useEffect(() => {
        if (!chartRef.current) return;

        if (chartInstance.current) {
            chartInstance.current.destroy();
        }

        const ctx = chartRef.current.getContext("2d");
        if (!ctx) return;

        const branches = Object.keys(data);
        const targetValues = branches.map(b => data[b].target);
        const actualValues = branches.map(b => data[b].actual);

        chartInstance.current = new Chart(ctx, {
            type: "bar",
            data: {
                labels: branches,
                datasets: [
                    {
                        label: "Target (₹)",
                        data: targetValues,
                        backgroundColor: "#10a5e8",
                        barThickness: 22
                    },
                    {
                        label: "Actual (₹)",
                        data: actualValues,
                        backgroundColor: "#10b981",
                        barThickness: 22
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback(value) {
                                if (typeof value === "number") {
                                    if (value >= 1_000_000) return value / 1_000_000 + "M";
                                    if (value >= 1_000) return value / 1_000 + "K";
                                }
                                return value;
                            }
                        }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label(ctx) {
                                return `${ctx.dataset.label}: ₹${ctx.parsed.y.toLocaleString("en-IN")}`;
                            }
                        }
                    }
                }
            }
        });

        return () => {
            if (chartInstance.current) chartInstance.current.destroy();
        };
    }, [data]);

    return <canvas ref={chartRef} style={{ width: "100%", height: "100%" }} />;
};

export default BranchPerformanceChart;
