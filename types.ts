
import { Timestamp } from 'firebase/firestore';

export type UserRole = 'Sales Person' | 'Branch Head' | 'Master';

export interface UserProfile {
    uid: string;
    firstName: string;
    lastName: string;
    fullName: string;
    email: string;
    branch: string;
    role: UserRole;
    createdAt: Timestamp;
}

export interface Customer {
    name: string;
    visitStatus: 'Pending' | 'Visit Done' | 'Not Visit';
    remark: string;
    isNew?: boolean;
}

export interface UnitTarget {
    unit: string;
    target: number;
}

export interface UnitActual extends UnitTarget {
    actual: number;
}

export interface Plan {
    id: string;
    salespersonId: string;
    salespersonName: string;
    branch: string;
    startDate: Timestamp;
    endDate: Timestamp;
    status: 'Planned' | 'Completed' | 'Canceled';
    customers: Customer[];
    unitTargets: UnitTarget[];
    unitActuals: UnitActual[];
    createdAt: Timestamp;
    updatedAt: Timestamp;
}
