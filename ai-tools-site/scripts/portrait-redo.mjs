// Run from a trusted support workstation. No customer input selects the wallet.
import { planProducts } from '../src/lib/creem/offer.ts';
import { redoReference } from '../src/lib/creem/redo.ts';

const [transaction, number, option] = process.argv.slice(2);
const email = process.env.REDO_VERIFIED_EMAIL?.trim().toLowerCase();
const key = process.env.CREEM_MODERATION_API_KEY;
if (!key?.startsWith('creem_') || !email || !transaction || !/^[a-zA-Z0-9_]+$/.test(transaction) ||
    !/^[123]$/.test(number ?? '') || (option && option !== '--apply')) throw Error('Check credentials, verified email, transaction and redo number');
const test = key.startsWith('creem_test_');
const base = test ? 'https://test-api.creem.io/v1/' : 'https://api.creem.io/v1/';
async function api(path, body) {
  const response = await fetch(base + path, {method:body ? 'POST':'GET', redirect:'error',
    signal:AbortSignal.timeout(15000), headers:{'x-api-key':key,'content-type':'application/json'},
    body:body ? JSON.stringify(body):undefined});
  if (!response.ok) throw Error('Creem returned ' + response.status + '. Reconcile before retrying.');
  return response.json();
}
const tx = await api('transactions?transaction_id=' + transaction);
if (tx.id !== transaction || !/^cust_[A-Za-z0-9]+$/.test(tx.customer)) throw Error('Missing customer');
const customer = await api('customers?customer_id=' + tx.customer);
if (customer.id !== tx.customer || customer.email?.toLowerCase() !== email) throw Error('Customer mismatch');
const orders = await api('customers/' + tx.customer + '/orders?page_number=1&page_size=100');
const order = orders.items.find(item => item.id === tx.order);
const reference = redoReference(tx, order, Number(number), planProducts(process.env), test);
const prior = await api('customer-credits/transactions?reference=' + encodeURIComponent(reference));
if (!Array.isArray(prior.data) || prior.data.length) throw Error('Already processed or uncertain. Review the ledger.');
const wallets = await api('customer-credits/accounts?customer_id=' + tx.customer + '&limit=100');
const matches = wallets.data.filter(item => item.customer_id === tx.customer && item.name === 'generation');
if (wallets.has_more || matches.length !== 1 || !/^cca_[A-Za-z0-9]+$/.test(matches[0].id)) throw Error('Wallet not uniquely verified');
console.log(test ? 'Sandbox' : 'Live', 'Eligible for one replacement.', option ? 'Applying' : 'Dry run only');
if (option === '--apply') {
  const result = await api('customer-credits/accounts/' + matches[0].id + '/credit',
    {amount:'1',reference,idempotency_key:reference});
  if (!/^cct_[A-Za-z0-9]+$/.test(result.id) || result.reference !== reference) throw Error('Reconcile in Creem');
  console.log('Recorded',result.id);
}
