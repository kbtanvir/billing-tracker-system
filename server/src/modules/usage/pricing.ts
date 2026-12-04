/**
 * Pricing math. Money is computed with integers (BigInt) and rounded half up
 * to cents once per invoice line, so totals always equal the sum of lines.
 */
export interface Plan {
  baseFee: string | number;
  includedUnits: number;
  overageRate: string | number; // dollars per unit, 4 decimals
  includedTokens: number;
  tokenOveragePerMillion: string | number; // dollars per 1M tokens, 4 decimals
}

export interface Usage {
  units: string | number; // API calls and other unit events, 2 decimals
  tokens: string | number; // whole tokens
}

const scaled = (value: string | number, decimals: number) =>
  BigInt(Math.round(Number(value) * 10 ** decimals));

const roundDiv = (value: bigint, divisor: bigint) =>
  (value + divisor / BigInt(2)) / divisor;

const positive = (value: bigint) => (value > BigInt(0) ? value : BigInt(0));

export function price(plan: Plan, usage: Usage) {
  const unitOver = positive(
    scaled(usage.units, 2) - scaled(plan.includedUnits || 0, 2),
  );
  const tokenOver = positive(
    scaled(usage.tokens, 0) - scaled(plan.includedTokens || 0, 0),
  );

  const baseCents = scaled(plan.baseFee || 0, 2);
  // (units * 1e2) * (dollars * 1e4) = dollars * 1e6; cents = that / 1e4
  const unitCents = roundDiv(
    unitOver * scaled(plan.overageRate || 0, 4),
    BigInt(10_000),
  );
  // tokens * (dollars per 1M * 1e4) = dollars * 1e10; cents = that / 1e8
  const tokenCents = roundDiv(
    tokenOver * scaled(plan.tokenOveragePerMillion || 0, 4),
    BigInt(100_000_000),
  );

  const dollars = (cents: bigint) => Number(cents) / 100;

  return {
    baseFee: dollars(baseCents),
    overageUnits: Number(unitOver) / 100,
    unitOverageFee: dollars(unitCents),
    overageTokens: Number(tokenOver),
    tokenOverageFee: dollars(tokenCents),
    overageFee: dollars(unitCents + tokenCents),
    totalAmount: dollars(baseCents + unitCents + tokenCents),
  };
}

export interface InvoiceLine {
  kind: 'BASE' | 'INCLUDED' | 'OVERAGE' | 'TOTAL';
  description: string;
  quantity: number | null;
  amount: number;
}

/** The lines of an invoice. TOTAL equals the sum of the lines before it. */
export function invoiceLinesFor(plan: Plan, usage: Usage): InvoiceLine[] {
  const totals = price(plan, usage);
  const units = Number(usage.units);
  const tokens = Number(usage.tokens);
  return [
    {
      kind: 'BASE',
      description: 'Plan base fee',
      quantity: 1,
      amount: totals.baseFee,
    },
    {
      kind: 'INCLUDED',
      description: `Units covered by plan (allowance ${plan.includedUnits || 0})`,
      quantity: Math.min(units, plan.includedUnits || 0),
      amount: 0,
    },
    {
      kind: 'INCLUDED',
      description: `Tokens covered by plan (allowance ${plan.includedTokens || 0})`,
      quantity: Math.min(tokens, plan.includedTokens || 0),
      amount: 0,
    },
    {
      kind: 'OVERAGE',
      description: `Unit overage at ${Number(plan.overageRate)} USD per unit`,
      quantity: totals.overageUnits,
      amount: totals.unitOverageFee,
    },
    {
      kind: 'OVERAGE',
      description: `Token overage at ${Number(plan.tokenOveragePerMillion)} USD per million`,
      quantity: totals.overageTokens,
      amount: totals.tokenOverageFee,
    },
    {
      kind: 'TOTAL',
      description: 'Total due (USD)',
      quantity: null,
      amount: totals.totalAmount,
    },
  ];
}
