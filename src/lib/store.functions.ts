import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { clientOrderPayload } from './order-access';
import { z } from 'zod';

const payload = z.record(z.string(), z.unknown());
const storeInput = z.object({ password: z.string().optional(), orders: z.array(payload).max(2000), notifs: z.array(payload).max(5000) });

export const adminPullStore = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { password?: string }) => input)
  .handler(async ({ context }) => {
    const { data: admin, error } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (error || !admin) throw new Error('Forbidden');
    const [orders, notifs] = await Promise.all([
      context.supabase.from('orders').select('payload').limit(2000),
      context.supabase.from('notifications').select('payload').limit(5000),
    ]);
    if (orders.error || notifs.error) throw new Error(orders.error?.message ?? notifs.error?.message);
    return { orders: (orders.data ?? []).map(r => r.payload), notifs: (notifs.data ?? []).map(r => r.payload) };
  });

export const adminPushStore = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => storeInput.parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin, error } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (error || !admin) throw new Error('Forbidden');
    // Privileged writes are allowed only after the authenticated role check.
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    for (const order of data.orders) {
      const id = String(order['id'] ?? '');
      const existing = await context.supabase.from('orders').select('owner_id').eq('id', id).maybeSingle();
      if (!existing.data) continue;
      const ownerId = existing.data.owner_id;
      const result = await supabaseAdmin.from('orders').update({ payload: order as never }).eq('id', id);
      if (result.error) throw new Error(result.error.message);
      const notifs = data.notifs.filter(n => n['orderId'] === id && n['id']);
      if (notifs.length) {
        const result = await supabaseAdmin.from('notifications').upsert(notifs.map(n => ({ id: String(n['id']), order_id: id, owner_id: ownerId, payload: n as never })));
        if (result.error) throw new Error(result.error.message);
      }
    }
    return { ok: true as const };
  });

export const pushClientOrder = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ order: payload, notifs: z.array(payload).max(200) }).parse(input))
  .handler(async ({ data, context }) => {
    const id = String(data.order['id'] ?? '');
    if (!id) return { ok: false as const, error: 'missing_fields' };
    const existing = await context.supabase.from('orders').select('owner_id, payload').eq('id', id).maybeSingle();
    if (existing.error) throw new Error(existing.error.message);
    if (existing.data && existing.data.owner_id !== context.userId) return { ok: false as const, error: 'forbidden' };
    const next = clientOrderPayload(data.order, existing.data ? existing.data.payload as Record<string, unknown> : null);
    const result = await context.supabase.from('orders').upsert({ id, owner_id: context.userId, payload: next as never });
    if (result.error) throw new Error(result.error.message);
    // Notification identifiers cannot be used to overwrite another customer's entries.
    const own = data.notifs.filter(n => n['orderId'] === id && n['id'] && ['quote_request', 'payment_proof', 'transfer', 'cod', 'sales_contact', 'edit_request', 'payment_resubmitted'].includes(String(n['kind'])));
    if (own.length) {
      const result = await context.supabase.from('notifications').upsert(own.map(n => ({ id: String(n['id']), order_id: id, owner_id: context.userId, payload: { ...n, state: 'sent' } as never })));
      if (result.error) throw new Error(result.error.message);
    }
    return { ok: true as const };
  });

export const pullClientOrders = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { items?: { id: string; token: string }[]; phone?: string }) => input)
  .handler(async ({ context }) => {
    const [orders, notifs] = await Promise.all([
      context.supabase.from('orders').select('payload').eq('owner_id', context.userId).limit(500),
      context.supabase.from('notifications').select('payload').eq('owner_id', context.userId).limit(2000),
    ]);
    if (orders.error || notifs.error) throw new Error(orders.error?.message ?? notifs.error?.message);
    return { orders: (orders.data ?? []).map(r => r.payload), notifs: (notifs.data ?? []).map(r => r.payload) };
  });
