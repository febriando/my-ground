import { Link, useForm } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
import type { FormEvent } from 'react';
import AppLayout from '../../layouts/AppLayout';

export default function Register() {
    const form = useForm({
        name: '',
        email: '',
        password: '',
        role: 'buyer',
        phone: '',
        agency_name: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post('/daftar');
    };

    return (
        <AppLayout>
            <div className="max-w-md mx-auto px-4 py-14">
                <div className="bg-white border border-slate-200 rounded p-6">
                    <h1 className="text-xl font-extrabold text-[#0B1F3A] flex items-center gap-2">
                        <UserPlus className="w-5 h-5 text-[#15803D]" />
                        Daftar Akun Smart Property
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                        Pilih peran sebagai Pembeli atau Penjual/Agen Properti.
                    </p>

                    <form onSubmit={submit} className="mt-5 space-y-3.5">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Peran Akun</label>
                            <div className="grid grid-cols-2 gap-2">
                                {[
                                    { id: 'buyer', label: 'Pembeli' },
                                    { id: 'seller', label: 'Penjual / Agen' },
                                ].map((r) => (
                                    <button
                                        key={r.id}
                                        type="button"
                                        onClick={() => form.setData('role', r.id)}
                                        className={`py-2 rounded border text-xs font-bold cursor-pointer ${
                                            form.data.role === r.id
                                                ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                                                : 'bg-white text-slate-700 border-slate-300'
                                        }`}
                                    >
                                        {r.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap *</label>
                            <input
                                required
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                            />
                            {form.errors.name && <p className="text-xs text-red-600 mt-1">{form.errors.name}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Email *</label>
                            <input
                                type="email"
                                required
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                            />
                            {form.errors.email && <p className="text-xs text-red-600 mt-1">{form.errors.email}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Telepon / WhatsApp</label>
                            <input
                                value={form.data.phone}
                                onChange={(e) => form.setData('phone', e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                            />
                        </div>
                        {form.data.role === 'seller' && (
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Agensi (opsional)</label>
                                <input
                                    value={form.data.agency_name}
                                    onChange={(e) => form.setData('agency_name', e.target.value)}
                                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                                />
                            </div>
                        )}
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Password (min. 8 karakter) *</label>
                            <input
                                type="password"
                                required
                                minLength={8}
                                value={form.data.password}
                                onChange={(e) => form.setData('password', e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                            />
                            {form.errors.password && (
                                <p className="text-xs text-red-600 mt-1">{form.errors.password}</p>
                            )}
                        </div>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="w-full py-2.5 bg-[#15803D] hover:bg-[#166534] text-white text-sm font-bold rounded cursor-pointer disabled:opacity-60"
                        >
                            {form.processing ? 'Mendaftarkan...' : 'Buat Akun'}
                        </button>
                    </form>

                    <p className="text-xs text-center text-slate-600 mt-4">
                        Sudah punya akun?{' '}
                        <Link href="/masuk" className="font-bold text-[#0B1F3A] hover:underline">
                            Masuk
                        </Link>
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}
