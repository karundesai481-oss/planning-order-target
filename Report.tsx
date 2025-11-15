
import React, { useState, useMemo } from 'react';
import type { Plan, UserProfile } from '../types';
import { filterPlansByRole, formatDateForDisplay, downloadCSVReport } from '../utils/helpers';
import Modal from '../components/Modal';
import { deletePlan } from '../services/firebaseService';
import LoadingSpinner from '../components/LoadingSpinner';

interface ReportProps {
    userProfile: UserProfile | null;
    plans: Plan[];
}

const Report: React.FC<ReportProps> = ({ userProfile, plans }) => {
    const [modalPlan, setModalPlan] = useState<Plan | null>(null);
    const [deleting, setDeleting] = useState(false);
    // Filters (same as dashboard)
    const [employeeFilter, setEmployeeFilter] = useState<string>('');
    const [branchFilter, setBranchFilter] = useState<string>('');
    const [yearFilter, setYearFilter] = useState<string>('');
    const [monthFilter, setMonthFilter] = useState<string>('');

    const visiblePlans = useMemo(() => filterPlansByRole(plans, userProfile), [plans, userProfile]);

    const toDate = (d: any) => {
        if (!d) return new Date();
        if (typeof d.toDate === 'function') return d.toDate();
        if (typeof d === 'object' && 'seconds' in d) return new Date(d.seconds * 1000);
        return new Date(d);
    };

    const completedTasks = useMemo(() => {
        return visiblePlans.filter(p => {
            if (p.status !== 'Completed') return false;
            if (employeeFilter && p.salespersonName !== employeeFilter) return false;
            if (branchFilter && p.branch !== branchFilter) return false;
            if (yearFilter && toDate(p.startDate).getFullYear().toString() !== yearFilter) return false;
            if (monthFilter && (toDate(p.startDate).getMonth() + 1).toString() !== monthFilter) return false;
            return true;
        });
    }, [visiblePlans, employeeFilter, branchFilter, yearFilter, monthFilter]);

    const canDownload = userProfile?.role === 'Master' || userProfile?.role === 'Branch Head';

    const handleDeletePlan = async (plan: Plan) => {
        if (!window.confirm(`Are you sure you want to delete this report for ${plan.salespersonName}? This action cannot be undone.`)) {
            return;
        }
        
        setDeleting(true);
        try {
            await deletePlan(plan.id);
            alert('Report deleted successfully.');
        } catch (error) {
            console.error("Error deleting plan:", error);
            alert('Failed to delete report. Please try again.');
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-4">
                <h1 className="text-3xl font-bold text-gray-800">Completed Reports ({completedTasks.length})</h1>
                <div className="flex gap-3 items-center">
                    <div className="bg-white p-3 rounded-lg shadow-sm border">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Employee</label>
                        <select value={employeeFilter} onChange={e => setEmployeeFilter(e.target.value)} className="w-48 px-2 py-1 border border-gray-300 rounded-md text-sm">
                            <option value="">All Employees</option>
                            {Array.from(new Set(visiblePlans.map(p => p.salespersonName))).map(name => (
                                <option key={name} value={name}>{name}</option>
                            ))}
                        </select>
                    </div>
                    {userProfile && (userProfile.role === 'Master' || userProfile.role === 'Branch Head') && (
                        <div className="bg-white p-3 rounded-lg shadow-sm border">
                            <label className="block text-xs font-medium text-gray-700 mb-1">Branch</label>
                            <select value={branchFilter} onChange={e => setBranchFilter(e.target.value)} className="w-40 px-2 py-1 border border-gray-300 rounded-md text-sm">
                                <option value="">All Branches</option>
                                {Array.from(new Set(visiblePlans.map(p => p.branch))).map(b => (
                                    <option key={b} value={b}>{b}</option>
                                ))}
                            </select>
                        </div>
                    )}
                    <div className="bg-white p-3 rounded-lg shadow-sm border">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Year</label>
                        <select value={yearFilter} onChange={e => setYearFilter(e.target.value)} className="w-28 px-2 py-1 border border-gray-300 rounded-md text-sm">
                            <option value="">Any Year</option>
                            {Array.from(new Set(visiblePlans.map(p => toDate(p.startDate).getFullYear().toString()))).map(y => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
                    </div>
                    <div className="bg-white p-3 rounded-lg shadow-sm border">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Month</label>
                        <select value={monthFilter} onChange={e => setMonthFilter(e.target.value)} className="w-28 px-2 py-1 border border-gray-300 rounded-md text-sm">
                            <option value="">Any Month</option>
                            {[...Array(12)].map((_, i) => (
                                <option key={i+1} value={(i+1).toString()}>{i+1}</option>
                            ))}
                        </select>
                    </div>
                    {canDownload && (
                        <button onClick={() => downloadCSVReport(completedTasks)} className="flex items-center bg-primary text-white py-2 px-4 rounded-lg text-sm hover:bg-blue-700 transition shadow-md">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z" /><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.022 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" /></svg>
                            Download CSV
                        </button>
                    )}
                </div>
            </div>

            <div className="overflow-x-auto bg-white rounded-xl shadow-2xl">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Branch</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employee</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Plan Date</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Target</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actual</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Achieved (%)</th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                            {canDownload && <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Delete</th>}
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {completedTasks.length > 0 ? completedTasks.map(plan => {
                            const totalTarget = plan.unitTargets.reduce((sum, ut) => sum + ut.target, 0);
                            const totalActual = plan.unitActuals.reduce((sum, ua) => sum + ua.actual, 0);
                            const achievement = totalTarget > 0 ? ((totalActual / totalTarget) * 100) : 0;
                            return (
                                <tr key={plan.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{plan.branch}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-secondary">{plan.salespersonName}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDateForDisplay(plan.startDate)} - {formatDateForDisplay(plan.endDate)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">{totalTarget.toLocaleString('en-IN')}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-semibold text-right">{totalActual.toLocaleString('en-IN')}</td>
                                    <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold text-right ${achievement >= 100 ? 'text-green-600' : 'text-red-600'}`}>{achievement.toFixed(2)}%</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                                        <button onClick={() => setModalPlan(plan)} className="text-primary hover:text-blue-700 font-medium">View Details</button>
                                    </td>
                                    {canDownload && (
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                                            <button 
                                                onClick={() => handleDeletePlan(plan)} 
                                                disabled={deleting}
                                                className="text-red-600 hover:text-red-800 font-medium disabled:opacity-50">
                                                Delete
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            );
                        }) : (
                             <tr><td colSpan={canDownload ? 8 : 7} className="text-center py-8 text-gray-500">No completed reports found.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {modalPlan && <ReportDetailsModal plan={modalPlan} onClose={() => setModalPlan(null)} />}
        </div>
    );
};

const ReportDetailsModal = ({ plan, onClose }: { plan: Plan, onClose: () => void }) => {
    const totalTarget = plan.unitTargets.reduce((sum, ut) => sum + ut.target, 0);
    const totalActual = plan.unitActuals.reduce((sum, ua) => sum + ua.actual, 0);
    const achievement = totalTarget > 0 ? ((totalActual / totalTarget) * 100) : 0;

    return (
        <Modal isOpen={!!plan} onClose={onClose} title={`Report: ${plan.salespersonName}`}>
            <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm bg-gray-50 p-4 rounded-lg shadow-inner">
                    <p><strong>Total Target:</strong> <span className="text-secondary font-semibold">₹{totalTarget.toLocaleString('en-IN')}</span></p>
                    <p><strong>Total Actual:</strong> <span className="text-primary font-semibold">₹{totalActual.toLocaleString('en-IN')}</span></p>
                    <p><strong>Achievement:</strong> <span className={`${achievement >= 100 ? 'text-green-600' : 'text-red-600'} font-semibold`}>{achievement.toFixed(2)}%</span></p>
                    <p><strong>Status:</strong> <span className="text-green-600 font-semibold">{plan.status}</span></p>
                </div>
                
                <h4 className="text-lg font-semibold text-secondary mt-4 border-b pb-2">Unit Performance</h4>
                <div className="overflow-x-auto">
                     <table className="min-w-full divide-y divide-gray-200"><thead className="bg-gray-50"><tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Unit</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Target</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Actual</th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Achieved (%)</th>
                    </tr></thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {plan.unitActuals.map(ua => {
                            const unitAchievement = ua.target > 0 ? (ua.actual / ua.target * 100) : 0;
                            return (<tr key={ua.unit}>
                                <td className="px-4 py-2 text-sm font-medium text-secondary">{ua.unit}</td>
                                <td className="px-4 py-2 text-sm text-gray-500 text-right">{ua.target.toLocaleString('en-IN')}</td>
                                <td className="px-4 py-2 text-sm text-primary text-right">{ua.actual.toLocaleString('en-IN')}</td>
                                <td className={`px-4 py-2 text-sm font-semibold text-right ${unitAchievement >= 100 ? 'text-green-600' : 'text-red-600'}`}>{unitAchievement.toFixed(2)}%</td>
                            </tr>);
                        })}
                    </tbody></table>
                </div>

                <h4 className="text-lg font-semibold text-secondary mt-6 border-b pb-2">Customer Visit Details</h4>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200"><thead className="bg-gray-50"><tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                        <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Remark</th>
                    </tr></thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {plan.customers.map((c, i) => (
                        <tr key={i}>
                            <td className="px-4 py-2 text-sm font-medium text-secondary">{c.name}</td>
                            <td className="px-4 py-2 text-sm text-center font-semibold">{c.visitStatus}</td>
                            <td className="px-4 py-2 text-sm text-gray-700">{c.remark || 'N/A'}</td>
                        </tr>
                        ))}
                    </tbody></table>
                </div>
            </div>
        </Modal>
    )
};

export default Report;
