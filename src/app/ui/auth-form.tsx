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
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [pendaftaranTerkirim, setPendaftaranTerkirim] = useState(false);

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

      let result: unknown = null;
      try {
        result = await response.json();
      } catch {
        // A server error can return an HTML page instead of JSON.
      }

      if (
        isRegister &&
        response.status === 202 &&
        typeof result === 'object' &&
        result !== null &&
        'status' in result &&
        result.status === 'menunggu_persetujuan'
      ) {
        setPendaftaranTerkirim(true);
        return;
      }

      if (!response.ok) {
        const message =
          typeof result === 'object' && result !== null && 'error' in result
            ? String(result.error)
            : 'Server sedang bermasalah. Coba lagi sebentar lagi.';
        setError(message);
        return;
      }

      if (
        typeof result !== 'object' ||
        result === null ||
        !('peran' in result) ||
        (result.peran !== 'admin' && result.peran !== 'user')
      ) {
        setError('Respons server tidak sesuai. Coba lagi sebentar lagi.');
        return;
      }

      router.replace(result.peran === 'admin' ? '/admin/akses' : '/dashboard');
    } catch {
      setError('Tidak dapat terhubung. Periksa koneksi lalu coba lagi.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-[400px]">
        <header className="mb-6 flex items-center gap-3">
          <div
            aria-hidden="true"
            className="grid size-11 shrink-0 place-items-center rounded-panel bg-accent text-lg font-semibold text-white"
          >
            D
          </div>
          <div>
            <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.03em]">
              DompetKu
            </h1>
            <p className="mt-0.5 text-sm text-ink-muted">
              Pencatatan pemasukan dan pengeluaran pribadi.
            </p>
          </div>
        </header>

        {isRegister && pendaftaranTerkirim ? (
          <section
            aria-live="polite"
            className="rounded-panel border border-line bg-surface p-6 shadow-float sm:p-8"
          >
            <span className="inline-flex rounded-control bg-warning-bg px-2.5 py-1 text-xs font-semibold text-warning">
              Menunggu persetujuan
            </span>
            <h2 className="mt-4 text-lg font-semibold tracking-[-0.02em]">
              Permintaan pendaftaran terkirim
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Admin akan meninjau pendaftaranmu. Kamu bisa masuk setelah permintaan disetujui.
            </p>
            <Link
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-control bg-accent px-4 font-semibold text-white hover:bg-accent-hover"
              href="/login"
            >
              Kembali ke masuk
            </Link>
          </section>
        ) : (
          <section className="rounded-panel border border-line bg-surface p-6 shadow-float sm:p-8">
          <h2 className="text-lg font-semibold tracking-[-0.02em]">
            {isRegister ? 'Buat akun' : 'Masuk'}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {isRegister
              ? 'Admin akan meninjau pendaftaran sebelum akun bisa digunakan.'
              : 'Masuk untuk melanjutkan pencatatan keuangan.'}
          </p>

          <form className="mt-6 space-y-4" onSubmit={submit}>
            {isRegister && (
              <div>
                <label className="mb-1.5 block text-sm font-medium" htmlFor="nama">
                  Nama
                </label>
                <input
                  autoComplete="name"
                  className="min-h-11 w-full rounded-control border border-line bg-surface px-3 text-ink placeholder:text-ink-muted focus:border-accent"
                  id="nama"
                  maxLength={120}
                  minLength={2}
                  name="nama"
                  required
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="email">
                Email
              </label>
              <input
                autoComplete="email"
                autoCapitalize="none"
                className="min-h-11 w-full rounded-control border border-line bg-surface px-3 text-ink placeholder:text-ink-muted focus:border-accent"
                id="email"
                maxLength={320}
                name="email"
                required
                spellCheck={false}
                type="email"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="kataSandi">
                Kata sandi
              </label>
              <div className="relative">
                <input
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  className="min-h-11 w-full rounded-control border border-line bg-surface px-3 pr-20 text-ink placeholder:text-ink-muted focus:border-accent"
                  id="kataSandi"
                  minLength={8}
                  name="kataSandi"
                  required
                  type={passwordVisible ? 'text' : 'password'}
                />
                <button
                  aria-label={passwordVisible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  aria-pressed={passwordVisible}
                  className="absolute inset-y-0 right-0 min-w-20 rounded-r-control px-3 text-xs font-semibold text-accent hover:text-accent-hover"
                  onClick={() => setPasswordVisible((visible) => !visible)}
                  type="button"
                >
                  {passwordVisible ? 'Sembunyikan' : 'Tampilkan'}
                </button>
              </div>
            </div>

            {error && (
              <p
                aria-live="polite"
                className="rounded-control border border-line bg-danger-bg px-3 py-2.5 text-sm text-expense"
                role="alert"
              >
                {error}
              </p>
            )}

            <button
              className="mt-1 min-h-11 w-full rounded-control bg-accent px-4 font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-wait disabled:opacity-60"
              disabled={pending}
              type="submit"
            >
              {pending ? 'Memproses...' : isRegister ? 'Buat akun' : 'Masuk'}
            </button>
          </form>

          <p className="mt-6 border-t border-line pt-5 text-center text-sm text-ink-muted">
            {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
            <Link
              className="font-semibold text-accent underline decoration-accent/30 underline-offset-4 hover:decoration-accent"
              href={isRegister ? '/login' : '/register'}
            >
              {isRegister ? 'Masuk' : 'Daftar'}
            </Link>
          </p>
          </section>
        )}
      </div>
    </main>
  );
}
