import { beforeEach, describe, expect, it } from 'vitest';
import { isValidNip } from '../lib/validators';
import { db } from './db';
import { orders, visits } from './repo';
import { saveProfile } from './settings';
import { deleteTestOrders, generateTestOrders, testKinds, testNip, testOrderDraft, testPhone, testStart } from './test-orders';

/** Powtarzalne „losowanie” do testów. */
function seeded(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

beforeEach(async () => {
  await db.delete();
  await db.open();
  await saveProfile({ name: 'Maurycy', userId: 'admin-1' });
});

describe('zlecenia testowe', () => {
  it('mają znacznik TEST, nieistniejące telefony i e-maile oraz poprawny NIP przy fakturze VAT', () => {
    const rng = seeded(7);
    for (let i = 0; i < 200; i++) {
      const d = testOrderDraft(rng, 'Łódź');
      expect(d.test).toBe(true);
      expect(d.clientName.startsWith('TEST ')).toBe(true);
      expect(d.email.endsWith('@example.com')).toBe(true);
      expect(d.phones.length).toBeGreaterThan(0);
      for (const p of d.phones) expect(p.number).toMatch(/^000 \d{3} \d{3}$/);
      if (d.invoice === 'vat') expect(isValidNip(d.nip)).toBe(true);
      expect(d.postalCode).toMatch(/^9\d-\d{3}$/);
      expect(d.city).toBe('Łódź');
      expect(d.priceMax! >= d.priceMin!).toBe(true);
      expect(d.methods?.length).toBeGreaterThan(0);
    }
  });

  it('NIP i telefon testowy', () => {
    const rng = seeded(3);
    for (let i = 0; i < 50; i++) {
      expect(isValidNip(testNip(rng))).toBe(true);
      expect(testPhone(rng)).toMatch(/^000 \d{3} \d{3}$/);
    }
  });

  it('rozkłada rodzaje po równo i terminy mieszczą się w godzinach i dniach', () => {
    expect(testKinds({ count: 5, scheduled: true, unscheduled: true, done: true })).toEqual(['umowione', 'bez_terminu', 'wykonane', 'umowione', 'bez_terminu']);
    expect(testKinds({ count: 5, scheduled: false, unscheduled: false, done: false })).toEqual([]);
    const rng = seeded(11);
    for (let i = 0; i < 100; i++) {
      const start = testStart(rng, '2026-12-10', 7);
      expect(start >= '2026-12-11T08:00' && start <= '2026-12-17T17:30').toBe(true);
    }
  });

  it('tworzy zlecenia z zabiegami, wykonane z płatnością, i usuwa tylko testowe', async () => {
    const made = await generateTestOrders(
      { count: 6, city: 'Gdańsk', days: 7, scheduled: true, unscheduled: true, done: true, technicians: [{ id: 't1', name: 'Paweł' }] },
      seeded(5),
    );
    expect(made).toBe(6);
    const list = await orders.allRegions();
    expect(list).toHaveLength(6);
    const all = await visits.allRegions();
    expect(all.every((v) => v.assignedId === 't1')).toBe(true);
    const done = all.filter((v) => v.status === 'wykonany');
    expect(done).toHaveLength(2);
    for (const v of done) {
      expect(v.amount).toBeGreaterThan(0);
      expect(v.payMethod).toBeTruthy();
      expect(v.technicianId).toBe('t1');
    }
    expect(all.filter((v) => v.start === null)).toHaveLength(2);

    await orders.create({ ...list[0], test: false, clientName: 'Prawdziwy klient' } as never);
    expect(await deleteTestOrders()).toBe(6);
    const left = await orders.allRegions();
    expect(left.map((o) => o.clientName)).toEqual(['Prawdziwy klient']);
    expect((await visits.allRegions()).length).toBe(0);
  });
});
