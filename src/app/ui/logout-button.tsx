'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function LogoutButton() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function keluar() {
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) {
        setError('Tidak dapat keluar. Coba lagi.');
        setPending(false);
        return;
      }
      router.replace('/login');
    } catch {
      setError('Tidak dapat terhubung. Coba lagi.');
      setPending(false);
    }
  }

  return (
    <span>
      <button
        className="rounded-md border border-line px-3 py-2 text-sm font-medium hover:bg-surface-subtle disabled:opacity-60"
        disabled={pending}
        onClick={keluar}
        type="button"
      >
        {pending ? 'Keluar…' : 'Keluar'}
      </button>
      {error && <span className="ml-2 text-sm text-expense" role="status">{error}</span>}
    </span>
  );
}
