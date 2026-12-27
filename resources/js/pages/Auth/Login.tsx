import { Link, useForm } from '@inertiajs/react';
import { LogIn } from 'lucide-react';
import type { FormEvent } from 'react';
import AppLayout from '../../layouts/AppLayout';

export default function Login() {
    const form = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/masuk');
    };

    return (
        <AppLayout>
            <div className="max-w-md mx-auto px-4 py-14">
                <div className="bg-white border border-slate-200 rounded p-6">
                    <h1 className="text-xl font-extrabold text-[#0B1F3A] flex items-center gap-2">
                        <LogIn className="w-5 h-5 text-[#15803D]" />
                        Masuk ke Smart Property
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        Akses properti favorit, perbandingan, pasang iklan, atau dashboard admin.
                    </p>

                    <form onSubmit={submit} className="mt-5 space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                            <input
                                type="email"
                                required
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#15803D]"
                            />
                            {form.errors.email && (
                                <p className="text-xs text-red-600 mt-1">{form.errors.email}</p>
                            )}
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
                            <input
                                type="password"
                                required
                                value={form.data.password}
                                onChange={(e) => form.setData('password', e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#15803D]"
                            />
                            {form.errors.password && (
                                <p className="text-xs text-red-600 mt-1">{form.errors.password}</p>
                            )}
                        </div>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="w-full py-2.5 bg-[#0B1F3A] hover:bg-[#1E3A5F] text-white text-sm font-bold rounded cursor-pointer disabled:opacity-60"
                        >
                            {form.processing ? 'Memproses...' : 'Masuk'}
                        </button>
                    </form>

                    <div className="mt-5 p-3 bg-slate-50 border border-slate-200 rounded text-[11px] text-slate-600 space-y-1">
                        <div className="font-bold text-[#0B1F3A]">Akun Demo Cepat (Password: SmartProp123!):</div>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                            {[
                                { label: 'Admin', email: 'admin@smartproperty.id' },
                                { label: 'Penjual', email: 'penjual@smartproperty.id' },
                                { label: 'Pembeli', email: 'pembeli@smartproperty.id' },
                            ].map((acc) => (
                                <button
                                    key={acc.email}
                                    type="button"
                                    onClick={() =>
                                        form.setData((prev) => ({
                                            ...prev,
                                            email: acc.email,
                                            password: 'SmartProp123!',
                                        }))
                                    }
                                    className="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-emerald-50 font-semibold cursor-pointer"
                                >
                                    Isi {acc.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <p className="text-xs text-center text-slate-600 mt-4">
                        Belum punya akun?{' '}
                        <Link href="/daftar" className="font-bold text-[#15803D] hover:underline">
                            Daftar sekarang
                        </Link>
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}
