/** Splitting costs. Everything is in paise, so the parts always add up to the whole. */

export function splitEqually(totalPaise: number, memberIds: string[]): { memberId: string; amountPaise: number }[] {
  const base = Math.floor(totalPaise / memberIds.length);
  const extra = totalPaise - base * memberIds.length;
  return memberIds.map((memberId, i) => ({ memberId, amountPaise: base + (i < extra ? 1 : 0) }));
}

export interface SplitExpense {
  paidById: string | null;
  shares: { memberId: string; amountPaise: number }[];
}
export interface Payment {
  fromId: string;
  toId: string;
  amountPaise: number;
}

/** What each member is owed (positive) or owes (negative). The sum is always zero. */
export function balancesOf(memberIds: string[], expenses: SplitExpense[], settlements: Payment[]): Map<string, number> {
  const net = new Map(memberIds.map((id) => [id, 0]));
  const add = (id: string, amount: number) => net.set(id, (net.get(id) ?? 0) + amount);
  for (const { paidById, shares } of expenses) {
    // Expenses from before splitting existed have no payer and count for nobody.
    if (!paidById) continue;
    for (const share of shares) {
      add(paidById, share.amountPaise);
      add(share.memberId, -share.amountPaise);
    }
  }
  for (const { fromId, toId, amountPaise } of settlements) {
    add(fromId, amountPaise);
    add(toId, -amountPaise);
  }
  return net;
}

/** A short list of payments that brings every balance to zero. */
export function suggestPayments(balances: Map<string, number>): Payment[] {
  const debtors = [...balances].filter(([, v]) => v < 0).map(([id, v]) => ({ id, left: -v })).sort((a, b) => b.left - a.left);
  const creditors = [...balances].filter(([, v]) => v > 0).map(([id, v]) => ({ id, left: v })).sort((a, b) => b.left - a.left);
  const payments: Payment[] = [];
  let d = 0;
  let c = 0;
  while (d < debtors.length && c < creditors.length) {
    const amountPaise = Math.min(debtors[d].left, creditors[c].left);
    payments.push({ fromId: debtors[d].id, toId: creditors[c].id, amountPaise });
    debtors[d].left -= amountPaise;
    creditors[c].left -= amountPaise;
    if (!debtors[d].left) d++;
    if (!creditors[c].left) c++;
  }
  return payments;
}
