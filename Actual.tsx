import React, { useState, useMemo } from 'react';
import { doc, updateDoc, deleteDoc, Timestamp } from 'firebase/firestore';
import { db } from '../services/firebaseService';
import type { Plan, UserProfile, UnitActual, Customer } from '../types';
import { filterPlansByRole, formatDateForDisplay } from '../utils/helpers';
import LoadingSpinner from '../components/LoadingSpinner';

interface ActualProps {
    userProfile: UserProfile | null;
    plans: Plan[];
}

const Actual: React.FC<ActualProps> = ({ userProfile, plans }) => {
    const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
    const [loading, setLoading] = useState(false);

    const [employeeFilter, setEmployeeFilter] = useState<string>('');
    const [branchFilter, setBranchFilter] = useState<string>('');
    const [yearFilter, setYearFilter] = useState<string>('');
    const [monthFilter, setMonthFilter] = useState<string>('');

    const visiblePlans = useMemo(() => filterPlansByRole(plans, userProfile), [plans, userProfile]);

    const toDate = (d: any) => {
        if (!d) return new Date();
        if (typeof d.toDate === 'function') return d.toDate();
        return new Date(d);
    };

    const plannedTasks = useMemo(() => {
        return visiblePlans.filter(p => p.status === 'Planned' &&
            (!employeeFilter || p.salespersonName === employeeFilter) &&
            (!branchFilter || p.branch === branchFilter) &&
            (!yearFilter || toDate(p.startDate).getFullYear().toString() === yearFilter) &&
            (!monthFilter || (toDate(p.startDate).getMonth() + 1).toString() === monthFilter)
        );
    }, [visiblePlans, employeeFilter, branchFilter, yearFilter, monthFilter]);

    const handleOpenActualForm = (plan: Plan) => {
        const planCopy = JSON.parse(JSON.stringify(plan));
        if (!planCopy.unitActuals || planCopy.unitActuals.length === 0) {
            planCopy.unitActuals = planCopy.unitTargets.map((ut: any) => ({ ...ut, actual: 0 }));
        }
        setSelectedPlan(planCopy);
    };

    const handleActualSubmit = async (e: React.FormEvent<HTMLFormElement>, plan: Plan, unitActuals: UnitActual[], customers: Customer[]) => {
        e.preventDefault();
        setLoading(true);

        const updateData: Partial<Plan> = {
            unitActuals,
            customers,
            updatedAt: Timestamp.now(),
        };

        const totalActualSum = unitActuals.reduce((sum, ua) => sum + (ua.actual || 0), 0);
        const allCustomersFinal = customers.length > 0 && customers.every(c => c.visitStatus !== 'Pending');

        if (totalActualSum > 0 || allCustomersFinal) {
            updateData.status = 'Completed';
        }

        try {
            const planRef = doc(db, `artifacts/order-target-planning/public/data/plans/${plan.id}`);
            await updateDoc(planRef, {
                unitActuals: JSON.stringify(unitActuals),
                customers: JSON.stringify(customers),
                updatedAt: updateData.updatedAt,
                status: updateData.status || plan.status,
            });

            alert('Actuals saved successfully!');
            setSelectedPlan(null);
        } catch (error) {
            console.error('Actual submission failed:', error);
            alert('Failed to save actuals.');
        } finally {
            setLoading(false);
        }
    };

    const handleDeletePlan = async (planId: string) => {
        if (!window.confirm('Are you sure you want to permanently delete this plan?')) return;
        setLoading(true);
        try {
            const planRef = doc(db, `artifacts/order-target-planning/public/data/plans/${planId}`);
            await deleteDoc(planRef);
            alert('Plan deleted successfully.');
        } catch (error) {
            console.error("Deletion failed:", error);
            alert('Failed to delete plan.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <LoadingSpinner />;
    if (selectedPlan) {
        return <ActualForm plan={selectedPlan} onBack={() => setSelectedPlan(null)} onSubmit={handleActualSubmit} />;
    }

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-gray-800">Pending Actualization ({plannedTasks.length})</h1>

            <div className="flex items-center justify-between">
                <div className="flex gap-3">
                    <div className="bg-white p-2 rounded border">
                        <label className="block text-xs text-gray-600">Employee</label>
                        <select value={employeeFilter} onChange={e => setEmployeeFilter(e.target.value)} className="text-sm">
                            <option value="">All</option>
                            {Array.from(new Set(visiblePlans.map(p => p.salespersonName))).map(n =>
                                <option key={n} value={n}>{n}</option>
                            )}
                        </select>
                    </div>

                    {userProfile && (userProfile.role === 'Master' || userProfile.role === 'Branch Head') && (
                        <div className="bg-white p-2 rounded border">
                            <label className="block text-xs text-gray-600">Branch</label>
                            <select value={branchFilter} onChange={e => setBranchFilter(e.target.value)} className="text-sm">
                                <option value="">All</option>
                                {Array.from(new Set(visiblePlans.map(p => p.branch))).map(b =>
                                    <option key={b} value={b}>{b}</option>
                                )}
                            </select>
                        </div>
                    )}

                    <div className="bg-white p-2 rounded border">
                        <label className="block text-xs text-gray-600">Year</label>
                        <select value={yearFilter} onChange={e => setYearFilter(e.target.value)} className="text-sm">
                            <option value="">Any</option>
                            {Array.from(new Set(visiblePlans.map(p => toDate(p.startDate).getFullYear().toString()))).map(y =>
                                <option key={y} value={y}>{y}</option>
                            )}
                        </select>
                    </div>

                    <div className="bg-white p-2 rounded border">
                        <label className="block text-xs text-gray-600">Month</label>
                        <select value={monthFilter} onChange={e => setMonthFilter(e.target.value)} className="text-sm">
                            <option value="">Any</option>
                            {[...Array(12)].map((_, i) =>
                                <option key={i + 1} value={(i + 1).toString()}>{i + 1}</option>
                            )}
                        </select>
                    </div>
                </div>
            </div>

            <div className="overflow-x-auto bg-white rounded-xl shadow-2xl">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Branch</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Plan Date</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                        </tr>
                    </thead>

                    <tbody className="bg-white divide-y divide-gray-200">
                        {plannedTasks.length > 0 ? plannedTasks.map(plan => (
                            <tr key={plan.id}>
                                <td className="px-6 py-4 text-sm text-gray-500">{plan.branch}</td>
                                <td className="px-6 py-4 text-sm text-gray-700">
                                    {formatDateForDisplay(plan.startDate)} - {formatDateForDisplay(plan.endDate)}
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-500">{plan.salespersonName}</td>
                                <td className="px-6 py-4 text-sm">
                                    <button
                                        onClick={() => handleOpenActualForm(plan)}
                                        className="text-blue-600 hover:text-blue-800 font-medium mr-4"
                                    >
                                        Update Actual
                                    </button>

                                    <button
                                        onClick={() => handleDeletePlan(plan.id)}
                                        className="text-red-500 hover:text-red-700 font-medium"
                                    >
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={4} className="text-center py-8 text-gray-500">
                                    No plans pending actualization.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

interface ActualFormProps {
    plan: Plan;
    onBack: () => void;
    onSubmit: (e: React.FormEvent<HTMLFormElement>, plan: Plan, unitActuals: UnitActual[], customers: Customer[]) => void;
}

const ActualForm: React.FC<ActualFormProps> = ({ plan, onBack, onSubmit }) => {
    const [unitActuals, setUnitActuals] = useState<UnitActual[]>(plan.unitActuals);
    const [customers, setCustomers] = useState<Customer[]>(plan.customers);

    const handleAddCustomer = () => {
        setCustomers(prev => [...prev, { name: '', visitStatus: 'Pending', remark: '' }]);
    };

    const handleActualChange = (unit: string, value: string) => {
        const newActuals = [...unitActuals];
        const index = newActuals.findIndex(ua => ua.unit === unit);
        if (index !== -1) {
            newActuals[index].actual = parseInt(value, 10) || 0;
            setUnitActuals(newActuals);
        }
    };

    return (
        <div className="max-w-4xl mx-auto bg-white p-6 sm:p-8 rounded-xl shadow-2xl">
            <div className="flex justify-between items-center mb-6 border-b pb-4">
                <h2 className="text-2xl font-extrabold text-primary">Actualizing Plan: {plan.salespersonName}</h2>
                <button onClick={onBack} className="text-sm text-gray-500 hover:text-secondary">← Back</button>
            </div>

            <form onSubmit={(e) => onSubmit(e, plan, unitActuals, customers)} className="space-y-8">

                <div className="space-y-4">
                    <h3 className="text-xl font-semibold text-secondary">Customer Visit Actuals</h3>

                    <div className="flex justify-end mb-2">
                        <button
                            type="button"
                            onClick={handleAddCustomer}
                            className="px-3 py-1 rounded-md text-sm"
                            style={{ backgroundColor: "#3b82f6", color: "white",fontWeight: "600",border: "1px solid #3b82f6",display: "inline-block",cursor: "pointer", }}
                        >
                            + Add Customer
                        </button>
                    </div>

                    <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                        {customers.map((c, index) => (
                            <div key={index} className="p-3 border border-gray-200 rounded-lg bg-gray-50 space-y-2">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <input
                                        value={c.name}
                                        onChange={(e) => {
                                            const newCustomers = [...customers];
                                            newCustomers[index].name = e.target.value;
                                            setCustomers(newCustomers);
                                        }}
                                        className="px-2 py-1 border border-gray-300 rounded-md text-sm"
                                        placeholder="Name"
                                    />

                                    <select
                                        value={c.visitStatus}
                                        onChange={(e) => {
                                            const newCustomers = [...customers];
                                            newCustomers[index].visitStatus = e.target.value as any;
                                            setCustomers(newCustomers);
                                        }}
                                        className="px-2 py-1 border border-gray-300 rounded-md text-sm"
                                    >
                                        <option value="Pending">Pending</option>
                                        <option value="Visit Done">Visit Done</option>
                                        <option value="Not Visit">Not Visit</option>
                                    </select>

                                    <input
                                        value={c.remark}
                                        onChange={(e) => {
                                            const newCustomers = [...customers];
                                            newCustomers[index].remark = e.target.value;
                                            setCustomers(newCustomers);
                                        }}
                                        className="px-2 py-1 border border-gray-300 rounded-md text-sm"
                                        placeholder="Remark"
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="space-y-4">
                    <h3 className="text-xl font-semibold text-secondary">Unit Actuals (Rs.)</h3>

                    <table className="min-w-full divide-y divide-gray-200 rounded-xl overflow-hidden shadow-md">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-2 text-left text-xs font-medium">Unit</th>
                                <th className="px-4 py-2 text-right text-xs font-medium">Target</th>
                                <th className="px-4 py-2 text-right text-xs font-medium">Actual</th>
                            </tr>
                        </thead>

                        <tbody className="bg-white divide-y divide-gray-200">
                            {unitActuals.map(ua => (
                                <tr key={ua.unit}>
                                    <td className="px-4 py-2 text-sm">{ua.unit}</td>
                                    <td className="px-4 py-2 text-sm text-right">{ua.target}</td>
                                    <td className="px-4 py-2 text-sm text-right">
                                        <input
                                            type="number"
                                            value={ua.actual || ''}
                                            onChange={e => handleActualChange(ua.unit, e.target.value)}
                                            className="w-full p-1 border border-gray-300 rounded-md text-sm text-right"
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="pt-6">
                    <button
                        type="submit"
                        className="w-full py-3 px-4 rounded-full text-lg font-medium shadow-xl"
                        style={{ backgroundColor: "#3b82f6", color: "white",fontWeight: "600",border: "1px solid #3b82f6",display: "block",cursor: "pointer", }}
                    >
                        Save and Complete
                    </button>
                </div>

            </form>
        </div>
    );
};

export default Actual;
