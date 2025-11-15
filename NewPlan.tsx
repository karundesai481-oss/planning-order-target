import React, { useState, useRef, useEffect } from 'react';
import { addDoc, Timestamp } from 'firebase/firestore';
import { getPlanCollectionRef } from '../services/firebaseService';
import type { Customer, UnitTarget, UserProfile } from '../types';
import { UNITS } from '../constants';
import LoadingSpinner from '../components/LoadingSpinner';
import type { Page } from '../App';

interface NewPlanProps {
    userProfile: UserProfile | null;
    setPage: (page: Page) => void;
}

const NewPlan: React.FC<NewPlanProps> = ({ userProfile, setPage }) => {
    const today = new Date().toISOString().split('T')[0];

    const [startDate, setStartDate] = useState(today);
    const [endDate, setEndDate] = useState('');
    const [customers, setCustomers] = useState<Partial<Customer>[]>([]);
    const [unitTargets, setUnitTargets] = useState<UnitTarget[]>(() =>
        UNITS.map(u => ({ unit: u, target: 0 }))
    );
    const [quickCustomerName, setQuickCustomerName] = useState('');
    const [loading, setLoading] = useState(false);

    const lastCustomerInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (lastCustomerInputRef.current) {
            lastCustomerInputRef.current.focus();
        }
    }, [customers.length]);

    const handleAddCustomer = () => {
        if (quickCustomerName.trim()) {
            setCustomers(prev => [
                ...prev,
                { name: quickCustomerName.trim(), visitStatus: 'Pending', remark: '' }
            ]);
            setQuickCustomerName('');
        } else {
            setCustomers(prev => [...prev, { name: '', visitStatus: 'Pending', remark: '' }]);
        }
    };

    const handleCustomerChange = (index: number, name: string) => {
        const newCustomers = [...customers];
        newCustomers[index].name = name;
        setCustomers(newCustomers);
    };

    const handleRemoveCustomer = (index: number) => {
        if (customers.length > 1) {
            setCustomers(prev => prev.filter((_, i) => i !== index));
        } else {
            setCustomers([{ name: '' }]);
        }
    };

    const handleTargetChange = (unit: string, value: string) => {
        const newTargets = [...unitTargets];
        const idx = newTargets.findIndex(t => t.unit === unit);

        if (idx > -1) {
            newTargets[idx].target = parseInt(value, 10) || 0;
            setUnitTargets(newTargets);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!userProfile || !startDate || !endDate) {
            alert('Please fill in all required fields.');
            return;
        }

        const finalCustomers = customers.filter(
            c => c.name && c.name.trim() !== ''
        );

        if (finalCustomers.length === 0) {
            alert('Please add at least one customer.');
            return;
        }

        setLoading(true);

        const planData = {
            salespersonId: userProfile.uid,
            salespersonName: userProfile.fullName,
            branch: userProfile.branch,
            startDate: Timestamp.fromDate(new Date(startDate)),
            endDate: Timestamp.fromDate(new Date(endDate)),
            status: 'Planned',
            customers: JSON.stringify(
                finalCustomers.map(c => ({
                    ...c,
                    visitStatus: 'Pending',
                    remark: ''
                }))
            ),
            unitTargets: JSON.stringify(unitTargets),
            unitActuals: JSON.stringify([]),
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now()
        };

        try {
            await addDoc(getPlanCollectionRef(), planData);
            alert('New Sales Plan submitted successfully!');
            setPage('Actual');
        } catch (error) {
            console.error("Plan submission failed:", error);
            alert('Failed to submit plan. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <LoadingSpinner />;
    if (!userProfile) return <p>Loading user profile...</p>;

    return (
        <div className="max-w-4xl mx-auto bg-white p-6 sm:p-8 rounded-xl shadow-2xl">
            <h1 className="text-3xl font-extrabold text-primary mb-6 border-b pb-4">
                Create New Sales Plan
            </h1>

            <form onSubmit={handleSubmit} className="space-y-8">

                {/* USER INFO BLOCK */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm bg-gray-50 p-4 rounded-lg shadow-inner">
                    <div>
                        <span className="block text-xs font-medium text-gray-700 mb-1">Employee Name</span>
                        <p className="font-semibold text-secondary">{userProfile.fullName}</p>
                    </div>
                    <div>
                        <span className="block text-xs font-medium text-gray-700 mb-1">Branch</span>
                        <p className="font-semibold text-secondary">{userProfile.branch}</p>
                    </div>
                    <div>
                        <span className="block text-xs font-medium text-gray-700 mb-1">User Role</span>
                        <p className="font-semibold text-secondary">{userProfile.role}</p>
                    </div>
                </div>

                {/* DATE FIELDS */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                        <input
                            type="date"
                            required
                            value={startDate}
                            onChange={e => setStartDate(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-primary focus:border-primary"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                        <input
                            type="date"
                            required
                            min={startDate}
                            value={endDate}
                            onChange={e => setEndDate(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-primary focus:border-primary"
                        />
                    </div>
                </div>

                {/* CUSTOMER SECTION */}
                <div className="space-y-4">
                    <h3 className="text-xl font-semibold text-secondary">Customer Visit Plan</h3>

                    <div className="flex items-center gap-2 border-b pb-4">
                        <input
                            type="text"
                            placeholder="Customer Name"
                            value={quickCustomerName}
                            onChange={(e) => setQuickCustomerName(e.target.value)}
                            className="flex-grow px-3 py-2 border border-gray-300 rounded-md text-sm"
                        />

                        {/* FIXED ADD CUSTOMER BUTTON */}
                        <button
                            type="button"
                            onClick={handleAddCustomer}
                            className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 transition"
                        >
                            + Add Customer
                        </button>
                    </div>

                    <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                        {customers.map((customer, index) => (
                            <div key={index} className="flex items-center gap-2 p-2 border border-gray-100 rounded bg-white">
                                <span className="text-sm font-medium text-gray-500">{index + 1}.</span>

                                <input
                                    type="text"
                                    value={customer.name || ''}
                                    onChange={e => handleCustomerChange(index, e.target.value)}
                                    placeholder="Enter customer name"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-primary focus:border-primary"
                                    ref={index === customers.length - 1 ? lastCustomerInputRef : null}
                                />

                                <button
                                    type="button"
                                    onClick={() => handleRemoveCustomer(index)}
                                    className="text-red-500 hover:text-red-700 p-1"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" />
                                    </svg>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* UNIT TARGET TABLE */}
                <div className="space-y-4">
                    <h3 className="text-xl font-semibold text-secondary text-center">
                        Unit Target Planning (Value in Rs.)
                    </h3>

                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 rounded-xl overflow-hidden shadow-md">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 uppercase">Unit</th>
                                    <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 uppercase">Target</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {unitTargets.map((u) => (
                                    <tr key={u.unit}>
                                        <td className="px-4 py-2 text-sm font-medium text-secondary text-center">{u.unit}</td>
                                        <td className="px-4 py-2 text-sm text-center">
                                            <input
                                                type="number"
                                                min="0"
                                                value={u.target === 0 ? '' : u.target}
                                                onChange={e => handleTargetChange(u.unit, e.target.value)}
                                                placeholder="0"
                                                className="p-1 border border-gray-300 rounded-md text-sm text-right w-40 mx-auto"
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* FIXED SUBMIT BUTTON */}
                <div className="pt-6">
                    <button
                        type="submit"
                        className="w-full py-3 px-4 text-lg font-medium rounded-full text-white bg-yellow-500 
                                    hover:bg-yellow-600 shadow-xl transition"
                    >
                        {loading ? 'Submitting...' : 'Submit Plan'}
                    </button>
                </div>

            </form>
        </div>
    );
};

export default NewPlan;
