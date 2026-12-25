'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';

type Props = { mode: 'login' | 'register' };

export function AuthForm({ mode }: Props) {
  const router = useRouter();
  const isRegister = mode === 'register';
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setPending(true);
    const formData = new FormData(event.currentTarget);
    const body: Record<string, string> = {
      email: String(formData.get('email') ?? ''),
      kataSandi: String(formData.get('kataSandi') ?? ''),
    };
    if (isRegister) body.nama = String(formData.get('nama') ?? '');

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result: unknown = await response.json();
      if (!response.ok || typeof result !== 'object' || result === null || !('peran' in result)) {
        const message =
          typeof result === 'object' && result !== null && 'error' in result
            ? String(result.error)
            : 'Permintaan tidak berhasil. Coba lagi.';
        setError(message);
        return;
      }

      const peran = result.peran;
      router.replace(peran === 'admin' ? '/admin/akses' : '/dashboard');
    } catch {
      setError('Tidak dapat terhubung. Periksa koneksi lalu coba lagi.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <section className="w-full max-w-[400px]">
        <h1 className="text-[22px] font-semibold leading-tight">DompetKu</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Pencatatan pemasukan dan pengeluaran pribadi.
        </p>
        <h2 className="mt-8 text-lg font-semibold">{isRegister ? 'Buat akun' : 'Masuk'}</h2>
        {isRegister && (
          <p className="mt-1 text-sm text-ink-muted">
            Gunakan email yang telah diizinkan Admin untuk paket ini.
          </p>
        )}

        <form className="mt-5 space-y-4" onSubmit={submit}>
          {isRegister && (
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="nama">
                Nama
              </label>
              <input
                autoComplete="name"
                className="w-full rounded-md border border-line bg-surface px-3 py-2"
                id="nama"
                maxLength={120}
                minLength={2}
                name="nama"
                required
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="email">
              Email
            </label>
            <input
              autoComplete="email"
              className="w-full rounded-md border border-line bg-surface px-3 py-2"
              id="email"
              maxLength={320}
              name="email"
              required
              type="email"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="kataSandi">
              Kata sandi
            </label>
            <input
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              className="w-full rounded-md border border-line bg-surface px-3 py-2"
              id="kataSandi"
              minLength={8}
              name="kataSandi"
              required
              type="password"
            />
          </div>
          {error && (
            <p aria-live="polite" className="rounded-md bg-danger-bg px-3 py-2 text-sm text-expense">
              {error}
            </p>
          )}
          <button
            className="w-full rounded-md bg-accent px-4 py-2.5 font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
            disabled={pending}
            type="submit"
          >
            {pending ? 'Memproses…' : isRegister ? 'Daftar' : 'Masuk'}
          </button>
        </form>

        <p className="mt-5 text-sm text-ink-muted">
          {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
          <Link
            className="font-semibold text-accent underline underline-offset-2"
            href={isRegister ? '/login' : '/register'}
          >
            {isRegister ? 'Masuk' : 'Daftar'}
          </Link>
        </p>
      </section>
    </main>
  );
}
