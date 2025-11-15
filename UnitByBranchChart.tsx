import React, { useEffect, useRef } from "react";
import { Chart, registerables } from "chart.js";

Chart.register(...registerables);

interface UnitByBranchChartProps {
    data: { [branch: string]: { [unit: string]: number } };
}

const UnitByBranchChart: React.FC<UnitByBranchChartProps> = ({ data }) => {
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

        const allUnits = Array.from(
            new Set(
                Object.values(data).flatMap(branchUnits =>
                    Object.keys(branchUnits)
                )
            )
        );

        const datasets = allUnits.map((unit, i) => ({
            label: unit,
            data: branches.map(branch => data[branch][unit] || 0),
            backgroundColor: `hsl(${(i * 55) % 360}, 70%, 55%)`,
            stack: "units"
        }));

        chartInstance.current = new Chart(ctx, {
            type: "bar",
            data: {
                labels: branches,
                datasets
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { stacked: true },
                    y: {
                        beginAtZero: true,
                        stacked: true,
                        ticks: {
                            callback(val) {
                                if (typeof val === "number") {
                                    if (val >= 1_000_000) return val / 1_000_000 + "M";
                                    if (val >= 1_000) return val / 1_000 + "K";
                                }
                                return val;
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

export default UnitByBranchChart;
