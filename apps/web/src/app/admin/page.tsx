'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminIndexPage() {
  const router = useRouter();

  useEffect(() => {
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('accessToken') || localStorage.getItem('token')
        : null;
    router.replace(token ? '/admin/dashboard' : '/admin/login');
  }, [router]);

  return (
    <div className="min-h-screen bg-[#FFF8EC] flex items-center justify-center p-6">
      <p className="text-[#5C1A2B] font-semibold">Redirecting to DevSutra Admin...</p>
    </div>
  );
}
