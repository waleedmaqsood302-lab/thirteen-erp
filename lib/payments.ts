// lib/payments.ts -- pure payment helpers (unit-tested; no database access)
const toCents = (n: number) => Math.round(n * 100);
const fromCents = (c: number) => c / 100;

export interface PayRow { id: string; amount: number }

/**
 * Plans an admin REDUCTION of recorded payments: takes the amount off the NEWEST payments first.
 * Older rows (and their transaction IDs) are left untouched. Returns what to delete / shrink.
 */
export function planReduction(pays: PayRow[], removeCents: number): { del: string[]; upd: { id: string; amount: number }[]; leftover: number } {
  const del: string[] = [];
  const upd: { id: string; amount: number }[] = [];
  let left = removeCents;
  for (let i = pays.length - 1; i >= 0 && left > 0; i--) {
    const cents = toCents(pays[i].amount);
    if (cents <= left) {
      del.push(pays[i].id);
      left -= cents;
    } else {
      upd.push({ id: pays[i].id, amount: fromCents(cents - left) });
      left = 0;
    }
  }
  return { del, upd, leftover: left };
}
