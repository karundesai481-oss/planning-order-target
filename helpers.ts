import { Timestamp } from 'firebase/firestore';
// FIX: Import `UserProfile` type to fix 'Cannot find name' error.
import type { Plan, UserProfile } from '../types';
import { UNITS } from '../constants';

export const formatNumberWithUnit = (value: number, unitPref: 'auto' | 'K' | 'M' = 'auto'): string => {
    if (value == null || isNaN(value)) return '0';
    const v = Number(value);
    if (unitPref === 'K') return (v / 1000).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + 'K';
    if (unitPref === 'M') return (v / 1000000).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + 'M';
    
    if (Math.abs(v) >= 1000000) return (v / 1000000).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + 'M';
    if (Math.abs(v) >= 1000) return (v / 1000).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + 'K';
    return v.toLocaleString('en-IN');
};

export const formatDateForDisplay = (d?: Timestamp | Date | string): string => {
    if (!d) return 'N/A';
    try {
        let date: Date;
        // Firestore Timestamp instance
        if (typeof (d as any)?.toDate === 'function') {
            date = (d as any).toDate();
        } else if (typeof d === 'object' && d !== null && 'seconds' in (d as any)) {
            // plain object with seconds (serialized timestamp)
            date = new Date((d as any).seconds * 1000);
        } else {
            date = new Date(d as any);
        }
        if (!isNaN(date.getTime())) {
            // return dd/mm/yyyy explicitly
            const dd = String(date.getDate()).padStart(2, '0');
            const mm = String(date.getMonth() + 1).padStart(2, '0');
            const yyyy = String(date.getFullYear());
            return `${dd}/${mm}/${yyyy}`;
        }
    } catch (e) {
        // Fallthrough
    }
    return 'Invalid Date';
};

export const generateCSV = (data: Record<string, any>[]): string => {
    if (!data || data.length === 0) return '';

    const headers = Object.keys(data[0]);
    const csvRows = [headers.join(',')];

    for (const row of data) {
        const values = headers.map(header => {
            const escaped = ('' + row[header]).replace(/"/g, '""');
            return `"${escaped}"`;
        });
        csvRows.push(values.join(','));
    }

    return csvRows.join('\n');
};

export const downloadCSVReport = (plans: Plan[]) => {
    if (plans.length === 0) {
        alert('No completed reports found to download.');
        return;
    }

    const flatData = plans.map(plan => {
        const totalTarget = plan.unitTargets.reduce((sum, ut) => sum + (ut.target || 0), 0);
        const totalActual = plan.unitActuals.reduce((sum, ua) => sum + (ua.actual || 0), 0);
        const achievement = totalTarget > 0 ? ((totalActual / totalTarget) * 100).toFixed(2) : '0.00';

        const baseData: Record<string, any> = {
            ID: plan.id,
            Salesperson: plan.salespersonName,
            Branch: plan.branch,
            'Start Date': formatDateForDisplay(plan.startDate),
            'End Date': formatDateForDisplay(plan.endDate),
            Status: plan.status,
            'Total Target': totalTarget,
            'Total Actual': totalActual,
            'Achievement (%)': achievement,
        };

        UNITS.forEach(unit => {
            const ut = plan.unitTargets.find(t => t.unit === unit);
            const ua = plan.unitActuals.find(a => a.unit === unit);
            baseData[`${unit}_Target`] = ut ? ut.target : 0;
            baseData[`${unit}_Actual`] = ua ? ua.actual : 0;
        });
        
        baseData['Customer Visits'] = plan.customers.map(c => `${c.name} (${c.visitStatus})`).join('; ');
        
        return baseData;
    });

    const csvContent = generateCSV(flatData);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Sales_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    
    document.body.appendChild(link); 
    link.click();
    document.body.removeChild(link);
};

export const filterPlansByRole = (plans: Plan[], userProfile: UserProfile | null) => {
    if (!userProfile) return [];

    const { role, branch, uid } = userProfile;

    if (role === 'Master') {
        return plans;
    } else if (role === 'Branch Head') {
        return plans.filter(p => p.branch === branch);
    } else if (role === 'Sales Person') {
        return plans.filter(p => p.salespersonId === uid);
    }
    return [];
};
