import React, { useMemo, useState } from "react";
import type { Plan, UserProfile } from "../types";
import { filterPlansByRole, formatNumberWithUnit } from "../utils/helpers";

import VisitStatusChart from "../components/charts/VisitStatusChart";
import UnitPerformanceChart from "../components/charts/UnitPerformanceChart";
import BranchPerformanceChart from "../components/charts/BranchPerformanceChart";
import UnitByBranchChart from "../components/charts/UnitByBranchChart";

interface DashboardProps {
  userProfile: UserProfile | null;
  plans: Plan[];
}

interface KpiCardProps {
  title: string;
  value: string | number;
  valueClass?: string;
  prefix?: string;
  suffix?: string;
}

const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  valueClass = "text-secondary",
  prefix = "",
  suffix = "",
}) => (
  <div className="bg-white p-4 rounded-lg shadow-sm border">
    <p className="text-sm font-medium text-gray-500 truncate">{title}</p>
    <p className={`mt-1 text-2xl md:text-3xl font-bold ${valueClass}`}>
      {prefix}
      {value}
      {suffix}
    </p>
  </div>
);

const Dashboard: React.FC<DashboardProps> = ({ userProfile, plans }) => {
  const [displayUnit, setDisplayUnit] = useState<"auto" | "K" | "M">("auto");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");

  const visiblePlans = useMemo(
    () => filterPlansByRole(plans, userProfile),
    [plans, userProfile]
  );

  const toDate = (d: any) => {
    if (!d) return new Date();
    if (typeof d.toDate === "function") return d.toDate();
    return new Date(d);
  };

  const filteredPlans = useMemo(() => {
    return visiblePlans.filter((p) => {
      if (employeeFilter && p.salespersonName !== employeeFilter) return false;
      if (branchFilter && p.branch !== branchFilter) return false;

      if (yearFilter) {
        const year = toDate(p.startDate).getFullYear().toString();
        if (year !== yearFilter) return false;
      }

      if (monthFilter) {
        const month = (toDate(p.startDate).getMonth() + 1).toString();
        if (month !== monthFilter) return false;
      }

      return true;
    });
  }, [visiblePlans, employeeFilter, branchFilter, yearFilter, monthFilter]);

  const metrics = useMemo(() => {
    let totalTarget = 0;
    let totalActual = 0;

    const visitStatusCounts = {
      Pending: 0,
      "Visit Done": 0,
      "Not Visit": 0,
    };

    const unitData: any = {};
    const branchPerformance: any = {};
    const unitByBranch: any = {};

    filteredPlans.forEach((plan) => {
      plan.customers.forEach((c) => visitStatusCounts[c.visitStatus]++);

      // targets
      plan.unitTargets.forEach((ut) => {
        totalTarget += ut.target || 0;
        unitData[ut.unit] = unitData[ut.unit] || { target: 0, actual: 0 };
        unitData[ut.unit].target += ut.target || 0;

        if (!branchPerformance[plan.branch])
          branchPerformance[plan.branch] = { target: 0, actual: 0 };

        branchPerformance[plan.branch].target += ut.target || 0;
      });

      // actuals
      plan.unitActuals.forEach((ua) => {
        totalActual += ua.actual || 0;

        unitData[ua.unit] = unitData[ua.unit] || { target: 0, actual: 0 };
        unitData[ua.unit].actual += ua.actual || 0;

        branchPerformance[plan.branch].actual += ua.actual || 0;

        if (!unitByBranch[plan.branch]) unitByBranch[plan.branch] = {};
        unitByBranch[plan.branch][ua.unit] =
          (unitByBranch[plan.branch][ua.unit] || 0) + ua.actual;
      });
    });

    return {
      totalTarget,
      totalActual,
      achievement: totalTarget > 0 ? (totalActual / totalTarget) * 100 : 0,
      visitStatusCounts,
      unitData,
      branchPerformance,
      unitByBranch,

      // ⭐ FIXED — 3 KPIs added
      salesPersonCount: new Set(filteredPlans.map((p) => p.salespersonId)).size,
      branchCount: new Set(filteredPlans.map((p) => p.branch)).size,
      customerCount: new Set(
        filteredPlans.flatMap((p) =>
          p.customers.map((c) => c.name.trim())
        )
      ).size,
    };
  }, [filteredPlans]);

  return (
    <div className="space-y-4 md:space-y-6">
      {/* ------------ FILTERS ------------ */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Sales Dashboard</h1>

        <div className="flex gap-2 items-center flex-wrap w-full md:w-auto justify-start md:justify-end">
          {/* Employee */}
          <div className="bg-white p-2 md:p-3 rounded-lg shadow-sm border flex-1 min-w-[150px] md:min-w-[200px]">
            <label className="text-xs text-gray-700 block">Employee</label>
            <select
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
              className="w-full px-2 py-1 border rounded-md text-sm"
            >
              <option value="">All</option>
              {Array.from(
                new Set(visiblePlans.map((p) => p.salespersonName))
              ).map((e) => (
                <option key={e}>{e}</option>
              ))}
            </select>
          </div>

          {/* Branch */}
          {(userProfile?.role === "Master" ||
            userProfile?.role === "Branch Head") && (
            <div className="bg-white p-2 md:p-3 rounded-lg shadow-sm border flex-1 min-w-[150px] md:min-w-[180px]">
              <label className="text-xs text-gray-700 block">Branch</label>
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="w-full px-2 py-1 border rounded-md text-sm"
              >
                <option value="">All</option>
                {Array.from(new Set(visiblePlans.map((p) => p.branch))).map(
                  (b) => (
                    <option key={b}>{b}</option>
                  )
                )}
              </select>
            </div>
          )}

          {/* Year */}
          <div className="bg-white p-2 md:p-3 rounded-lg shadow-sm border flex-1 min-w-[120px] md:min-w-[150px]">
            <label className="text-xs text-gray-700 block">Year</label>
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="w-full px-2 py-1 border rounded-md text-sm"
            >
              <option value="">Any</option>
              {Array.from(
                new Set(
                  visiblePlans.map((p) =>
                    toDate(p.startDate).getFullYear().toString()
                  )
                )
              ).map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </div>

          {/* Month */}
          <div className="bg-white p-2 md:p-3 rounded-lg shadow-sm border flex-1 min-w-[120px] md:min-w-[150px]">
            <label className="text-xs text-gray-700 block">Month</label>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="w-full px-2 py-1 border rounded-md text-sm"
            >
              <option value="">Any</option>
              {[...Array(12)].map((_, i) => (
                <option key={i + 1}>{i + 1}</option>
              ))}
            </select>
          </div>

          {/* Display Unit */}
          <div className="bg-white p-2 md:p-3 rounded-lg shadow-sm border flex-1 min-w-[150px] md:min-w-[180px]">
            <label className="text-xs text-gray-700 block">Display Unit</label>
            <select
              value={displayUnit}
              onChange={(e) =>
                setDisplayUnit(e.target.value as "auto" | "K" | "M")
              }
              className="w-full px-2 py-1 border rounded-md text-sm"
            >
              <option value="auto">Auto</option>
              <option value="K">Thousands (K)</option>
              <option value="M">Millions (M)</option>
            </select>
          </div>
        </div>
      </div>

      {/* ------------ KPI ROW 1 ------------ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
        <KpiCard
          title="Total Target"
          value={formatNumberWithUnit(metrics.totalTarget, displayUnit)}
          prefix="₹"
          valueClass="text-primary"
        />
        <KpiCard
          title="Total Actual"
          value={formatNumberWithUnit(metrics.totalActual, displayUnit)}
          prefix="₹"
          valueClass="text-green-600"
        />
        <KpiCard
          title="Achievement"
          value={metrics.achievement.toFixed(2)}
          suffix="%"
          valueClass={
            metrics.achievement >= 100 ? "text-green-600" : "text-red-500"
          }
        />
        <KpiCard
          title="Visits Done"
          value={metrics.visitStatusCounts["Visit Done"]}
        />
      </div>

      {/* ------------ KPI ROW 2 ------------ */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
        <KpiCard title="Sales Persons" value={metrics.salesPersonCount} />
        <KpiCard title="Active Branches" value={metrics.branchCount} />
        <KpiCard title="Unique Customers" value={metrics.customerCount} />
      </div>

      {/* ------------ CHART ROW 1 ------------ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <div className="bg-white p-4 md:p-6 rounded-xl shadow-lg">
          <h3 className="text-base md:text-lg font-semibold mb-4">Visit Status Summary</h3>
          <div className="h-64 md:h-80">
            <VisitStatusChart data={metrics.visitStatusCounts} />
          </div>
        </div>

        <div className="bg-white p-4 md:p-6 rounded-xl shadow-lg lg:col-span-2">
          <h3 className="text-base md:text-lg font-semibold mb-4">
            Target Vs Actual — Unit Wise
          </h3>
          <div className="h-64 md:h-80">
            <UnitPerformanceChart data={metrics.unitData} />
          </div>
        </div>
      </div>

      {/* ------------ CHART ROW 2 ------------ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        {/* Branch Wise */}
        <div className="bg-white p-4 md:p-6 rounded-xl shadow-lg">
          <h3 className="text-base md:text-lg font-semibold mb-4">
            Target vs Actual — Branch Wise
          </h3>
          <div className="h-64 md:h-80">
            <BranchPerformanceChart data={metrics.branchPerformance} />
          </div>
        </div>

        {/* Unit by Branch */}
        <div className="bg-white p-4 md:p-6 rounded-xl shadow-lg">
          <h3 className="text-base md:text-lg font-semibold mb-4">
            Unit by Branch — Stacked Bar Chart
          </h3>
          <div className="h-64 md:h-80">
            <UnitByBranchChart data={metrics.unitByBranch} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
