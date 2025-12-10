'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { isAuthenticated, logout, getUserRole } from '@/lib/auth';

export default function Navbar() {
    const router = useRouter();
    const [isAuth, setIsAuth] = useState(false);
    const [role, setRole] = useState<string | null>(null);

    useEffect(() => {
        setIsAuth(isAuthenticated());
        setRole(getUserRole());
    }, []);

    const handleLogout = () => {
        logout();
        setIsAuth(false);
        setRole(null);
    };

    return (
        <nav className="bg-green-600 text-white p-4 shadow-md">
            <div className="container mx-auto flex justify-between items-center">
                <Link href="/" className="text-2xl font-bold">
                    AgriCycle Connect
                </Link>
                <div className="space-x-4">
                    {!isAuth ? (
                        <>
                            <Link href="/login" className="hover:text-green-200">Login</Link>
                            <Link href="/signup" className="hover:text-green-200">Signup</Link>
                        </>
                    ) : (
                        <>
                            <Link href={`/dashboard/${role}`} className="hover:text-green-200 capitalize">
                                {role} Dashboard
                            </Link>
                            <button onClick={handleLogout} className="hover:text-green-200">
                                Logout
                            </button>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}
