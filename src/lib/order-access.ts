export function clientOrderPayload(incoming: Record<string, unknown>, existing: Record<string, unknown> | null): Record<string, unknown> {
  // A customer may submit payment details, never approve a payment or fulfillment.
  if (existing) return {
    ...existing,
    method: incoming['method'], transferRef: incoming['transferRef'], proofName: incoming['proofName'],
    codConfirmed: incoming['codConfirmed'], editNote: incoming['editNote'],
  };
  return { ...incoming, status: 'created', needsPaymentFix: false, history: [{ status: 'created', at: Date.now() }] };
}