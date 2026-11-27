import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

export function ClientAccount({ onSuccess, onCancel }: { onSuccess: (name: string, phone: string) => void; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [registered, setRegistered] = useState(false);
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => { void supabase.auth.getSession().then(({ data }) => setRegistered(Boolean(data.session))); }, []);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      if (!registered) {
        if (signup) {
          const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
          if (error) throw error;
          if (!data.session) { setMessage('تحقق من بريدك الإلكتروني لتفعيل الحساب، ثم سجّل الدخول.'); setSignup(false); return; }
        } else {
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw error;
        }
      }
      onSuccess(name.trim(), phone.trim());
    } catch { setMessage('تعذّر تسجيل الدخول. تحقق من البريد وكلمة المرور وتفعيل الحساب.'); }
    finally { setBusy(false); }
  };
  return <form onSubmit={submit} className="w-full max-w-sm space-y-3 rounded-lg border border-border bg-card p-5 text-card-foreground shadow-lg" dir="rtl">
    <h2 className="text-center text-xl font-bold">{signup ? 'حساب جديد' : 'تسجيل الدخول'}</h2>
    <label className="block text-sm">اسم العميل<input required value={name} onChange={e => setName(e.target.value)} className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3" /></label>
    <label className="block text-sm">رقم العميل<input required type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3" /></label>
    {!registered && <>
      <label className="block text-sm">البريد الإلكتروني<input required type="email" dir="ltr" value={email} onChange={e => setEmail(e.target.value)} className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3" /></label>
      <label className="block text-sm">كلمة المرور<input required minLength={8} type="password" value={password} onChange={e => setPassword(e.target.value)} className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3" /></label>
    </>}
    {message && <p role="status" className="text-sm text-destructive">{message}</p>}
    <Button type="submit" disabled={busy} className="w-full">{busy ? 'جارٍ التحقق…' : 'دخول ومتابعة'}</Button>
    {!registered && <Button type="button" variant="ghost" className="w-full" onClick={() => setSignup(!signup)}>{signup ? 'لدي حساب' : 'إنشاء حساب جديد'}</Button>}
    <Button type="button" variant="ghost" className="w-full" onClick={onCancel}>إلغاء</Button>
  </form>;
}