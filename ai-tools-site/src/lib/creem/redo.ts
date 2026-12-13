import { planKeys, planProducts, portraitPlans } from './offer.ts';

type Order = {
  id: string; status: string; customer: string; product: string; transaction: string;
  amount: number; currency: string; mode: string;
};
type Payment = {
  id: string; order: string; customer: string; status: string; refunded_amount?: number;
  amount_paid: number; mode: string;
};

// Support-only. The recipient and grant size are never supplied by the customer.
export function redoReference(payment: Payment, order: Order, slot: number,
  products: ReturnType<typeof planProducts>, test: boolean) {
  const matches = planKeys.filter(key => products[key] && products[key] === order?.product);
  if (matches.length !== 1) throw new Error('Unknown product');
  const plan = portraitPlans[matches[0]];
  if (!Number.isSafeInteger(slot) || slot < 1 || slot > plan.redos ||
    !order.id || !payment.id || !payment.customer || payment.customer !== order.customer ||
    payment.id !== order.transaction || payment.order !== order.id ||
    payment.status !== 'paid' || order.status !== 'paid' || (payment.refunded_amount ?? 0) !== 0 ||
    !Number.isSafeInteger(payment.amount_paid) || payment.amount_paid <= 0 ||
    order.currency !== 'USD' || order.amount !== plan.cents ||
    order.mode !== payment.mode || (test ? !['test','sandbox'].includes(order.mode) : order.mode !== 'prod')) {
    throw new Error('Ineligible order or redo number');
  }
  return `portrait-redo:${order.id}:${slot}`;
}
