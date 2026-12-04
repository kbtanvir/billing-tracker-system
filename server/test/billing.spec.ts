import { admin, call, newCustomer } from './api';

async function issued(id: string, key: Record<string, string>) {
  for (let attempt = 0; attempt < 50; attempt++) {
    const { data } = await call('GET', `/invoices/${id}`, key);
    if (data.status === 'ISSUED') return data;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error('invoice was not issued');
}

describe('close cycle', () => {
  it('issues an invoice with lines and a file, then starts fresh', async () => {
    const { id, key } = await newCustomer();
    await call('POST', '/usage', key, {
      event_id: 'a',
      eventType: 'TOKENS',
      units: 1_420_000,
    });

    const closed = await call('POST', `/usage/billing/${id}`, admin);
    expect(closed.status).toBe(202);
    const invoice = await issued(closed.data.invoiceId, key);

    expect(invoice.totalAmount).toBe(34.04);
    expect(invoice.lines.map((l: any) => [l.kind, l.amount])).toEqual([
      ['BASE', 29],
      ['INCLUDED', 0],
      ['INCLUDED', 0],
      ['OVERAGE', 0],
      ['OVERAGE', 5.04],
      ['TOTAL', 34.04],
    ]);
    const file = await call('GET', `/invoices/${invoice.id}/download`, key);
    expect(file.text).toContain('"TOTAL","Total due (USD)","","34.04"');
    const summary = await call('GET', '/usage/summary', key);
    expect(summary.data.totalTokens).toBe(0);

    const other = await newCustomer();
    expect((await call('GET', `/invoices/${invoice.id}`, other.key)).status).toBe(
      404,
    );
  });

  it('resets a customer without errors', async () => {
    const { id, key } = await newCustomer();
    await call('POST', '/usage', key, {
      event_id: 'a',
      eventType: 'API_CALL',
      units: 3,
    });
    await call('POST', `/usage/billing/${id}`, admin);
    expect((await call('DELETE', `/usage/${id}`, admin)).status).toBe(200);
    expect((await call('GET', '/invoices', key)).data).toEqual([]);
  });
});
