import { describe, expect, it } from 'vitest';
import { clientOrderPayload } from '@/lib/order-access';

describe('Customer order access', () => {
  it('cannot self-approve a new payment', () => {
    expect(clientOrderPayload({ status: 'payment_verified' }, null)['status']).toBe('created');
  });
  it('cannot overwrite the approved total or fulfillment status', () => {
    const stored = { total: 2500, status: 'preparing' };
    const updated = clientOrderPayload({ total: 1, status: 'completed', transferRef: 'REF123' }, stored);
    expect(updated['total']).toBe(2500);
    expect(updated['status']).toBe('preparing');
    expect(updated['transferRef']).toBe('REF123');
  });
});