import React, { useState } from 'react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { Timestamp, setDoc } from 'firebase/firestore';
import { auth, getUserProfileDocRef } from '../services/firebaseService';
import { BRANCHES, COMPANY_LOGO_URL, COMPANY_NAME } from '../constants';
import type { UserRole } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';

const Auth: React.FC = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const [regBranch, setRegBranch] = useState('');
    const [regRole, setRegRole] = useState<UserRole | ''>('');

    // ---------------- LOGIN ----------------
    const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        const formData = new FormData(e.currentTarget);
        const email = formData.get('email') as string;
        const password = formData.get('password') as string;

        try {
            await signInWithEmailAndPassword(auth, email, password);
        } catch (err: any) {
            setError(err.message || 'Login failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    // ---------------- REGISTER ----------------
    const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        const formData = new FormData(e.currentTarget);
        const firstName = formData.get('firstname') as string;
        const lastName = formData.get('lastname') as string;
        const email = formData.get('email') as string;
        const password = formData.get('password') as string;
        const confirmPassword = formData.get('confirmPassword') as string;

        const role = regRole as UserRole;
        const branch = regBranch;

        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            setLoading(false);
            return;
        }

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            const finalBranch = role === 'Master' ? 'All Branches' : branch;

            const profileData = {
                uid: user.uid,
                firstName,
                lastName,
                fullName: `${firstName} ${lastName}`.trim(),
                email,
                branch: finalBranch,
                role,
                createdAt: Timestamp.now()
            };

            await setDoc(getUserProfileDocRef(user.uid), profileData);
            await sendEmailVerification(user);

            alert('Registration successful! Verification email sent.');
        } catch (err: any) {
            setError(err.message || 'Registration failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-6 bg-white p-8 shadow-2xl rounded-xl">

                {loading && <LoadingSpinner />}

                <div className="text-center">
                    <img className="mx-auto h-16 w-auto rounded-lg" src={COMPANY_LOGO_URL} alt={COMPANY_NAME} />
                    <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
                        {isLogin ? 'Sign in to your account' : 'Create New Account'}
                    </h2>
                    <p className="mt-2 text-sm text-gray-600">{COMPANY_NAME} Sales Portal</p>
                </div>

                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                        {error}
                    </div>
                )}

                {/* ---------------- LOGIN FORM ---------------- */}
                {isLogin ? (
                    <form className="mt-8 space-y-6" onSubmit={handleLogin}>
                        <div className="rounded-md shadow-sm space-y-3">
                            <input
                                name="email"
                                type="email"
                                required
                                className="rounded-md block w-full px-3 py-3 border border-gray-300 text-gray-900"
                                placeholder="Email address"
                            />
                            <input
                                name="password"
                                type="password"
                                required
                                className="rounded-md block w-full px-3 py-3 border border-gray-300 text-gray-900"
                                placeholder="Password"
                            />
                        </div>

                        {/* ALWAYS VISIBLE BLUE SIGN-IN BUTTON */}
                        <button
                            type="submit"
                            className="w-full py-3 px-4 rounded-md text-sm font-medium"
                            style={{ backgroundColor: "#2563eb", color: "white" }}
                        >
                            Sign in
                        </button>
                    </form>
                ) : (

                    /* ---------------- REGISTER FORM ---------------- */
                    <form className="mt-8 space-y-6" onSubmit={handleRegister}>
                        <div className="rounded-md shadow-sm space-y-3">

                            <div className="grid grid-cols-2 gap-2">
                                <input name="firstname" type="text" required className="rounded-md px-3 py-3 border border-gray-300 text-gray-900" placeholder="First Name" />
                                <input name="lastname" type="text" required className="rounded-md px-3 py-3 border border-gray-300 text-gray-900" placeholder="Last Name" />
                            </div>

                            <input name="email" type="email" required className="rounded-md px-3 py-3 border border-gray-300 text-gray-900" placeholder="Email" />

                            <div className="grid grid-cols-2 gap-2">
                                <input id="reg-password" name="password" type={showPassword ? "text" : "password"} required className="rounded-md px-3 py-3 border border-gray-300 text-gray-900" placeholder="Password" />
                                <input id="reg-confirm-password" name="confirmPassword" type={showPassword ? "text" : "password"} required className="rounded-md px-3 py-3 border border-gray-300 text-gray-900" placeholder="Confirm Password" />
                            </div>

                            <div className="flex items-center text-sm gap-3">
                                <input id="reg-show-pass" type="checkbox" className="h-4 w-4" checked={showPassword} onChange={() => setShowPassword(!showPassword)} />
                                <label htmlFor="reg-show-pass" className="text-xs text-gray-600">Show Password</label>
                            </div>

                            {/* BRANCH */}
                            <select
                                name="branch"
                                required
                                value={regBranch}
                                onChange={(e) => setRegBranch(e.target.value)}
                                className="rounded-md px-3 py-3 border border-gray-300 text-gray-900"
                            >
                                <option value="">Select Branch</option>
                                {regRole === 'Master' && <option value="All Branches">All Branches</option>}
                                {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
                            </select>

                            {/* ROLE */}
                            <select
                                name="role"
                                required
                                value={regRole}
                                onChange={(e) => {
                                    const v = e.target.value as UserRole | '';
                                    setRegRole(v);
                                    if (v === 'Master') setRegBranch('All Branches');
                                    else if (regBranch === 'All Branches') setRegBranch('');
                                }}
                                className="rounded-md px-3 py-3 border border-gray-300 text-gray-900"
                            >
                                <option value="">Select Role</option>
                                <option value="Sales Person">Sales Person</option>
                                <option value="Branch Head">Branch Head</option>
                                <option value="Master">Master</option>
                            </select>

                        </div>

                        {/* ALWAYS VISIBLE YELLOW REGISTER BUTTON */}
                        <button
                            type="submit"
                            className="w-full py-3 px-4 rounded-md text-sm font-medium"
                            style={{ backgroundColor: "#facc15", color: "white" }}
                        >
                            Register & Sign in
                        </button>
                    </form>
                )}

                <div className="text-center">
                    <button
                        onClick={() => {
                            setIsLogin(!isLogin);
                            setError('');
                            setRegBranch('');
                            setRegRole('');
                        }}
                        className="text-sm text-blue-600 hover:text-blue-700 font-medium transition"
                    >
                        {isLogin ? "Don't have an account? Register Now" : "Already have an account? Sign In"}
                    </button>
                </div>

            </div>
        </div>
    );
};

export default Auth;
