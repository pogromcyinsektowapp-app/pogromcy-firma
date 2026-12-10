import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { getRegion, getUiSyncState, DEFAULT_BASE } from '../data/settings';
import { deleteTestOrders, generateTestOrders, testKinds, testOrders, TEST_COUNTS, TEST_DAYS, type TestPerson } from '../data/test-orders';
import { useFeedback } from '../ui/feedback';
import { Icon } from '../ui/icons';
import { Chips, Empty, Field, Group, Loading, Page } from '../ui/kit';

const supabaseApi = () => import('../data/sync/supabase');

/** Panel admina → Zlecenia testowe: losowe zlecenia do sprawdzania aplikacji i usuwanie ich jednym przyciskiem. */
export function TestOrdersPage() {
  const { confirm, run, toast } = useFeedback();
  const state = useLiveQuery(async () => (await getUiSyncState()) ?? null);
  const region = useLiveQuery(() => getRegion());
  const existing = useLiveQuery(async () => (await testOrders()).length);
  const [count, setCount] = useState<string>('10');
  const [days, setDays] = useState<string>('7');
  const [city, setCity] = useState(DEFAULT_BASE);
  const [scheduled, setScheduled] = useState(true);
  const [unscheduled, setUnscheduled] = useState(true);
  const [done, setDone] = useState(false);
  const [assign, setAssign] = useState(true);
  const [technicians, setTechnicians] = useState<TestPerson[] | null>(null);
  const [busy, setBusy] = useState(false);

  // Technicy regionu tego telefonu (z serwera); bez internetu: bez przydziału.
  useEffect(() => {
    if (!state?.orgId) return;
    void (async () => {
      try {
        const api = await supabaseApi();
        const [members, access] = await Promise.all([api.listMembers(state.orgId), api.listMemberBranches(state.orgId)]);
        const inRegion = (userId: string, branchId: string | null) =>
          branchId === state.branchId || access.some((a) => a.userId === userId && a.branchId === state.branchId);
        setTechnicians(
          members
            .filter((m) => m.approved && !m.suspended && m.role === 'technik' && inRegion(m.userId, m.branchId))
            .map((m) => ({ id: m.userId, name: m.displayName || m.email })),
        );
      } catch {
        setTechnicians([]);
      }
    })();
  }, [state?.orgId, state?.branchId]);

  if (state === undefined || region === undefined) return <Loading />;
  if (!state || state.role !== 'owner') {
    return (
      <Page title="Zlecenia testowe" back="/admin">
        <Empty icon="users" title="Zlecenia testowe są tylko dla admina firmy" />
      </Page>
    );
  }

  const n = Number(count);
  const planned = testKinds({ count: n, scheduled, unscheduled, done }).length;
  const regionName = region.name || state.branchName || 'bez nazwy';

  const generate = async () => {
    setBusy(true);
    await run(async () => {
      const made = await generateTestOrders({
        count: n,
        city: city.trim() || DEFAULT_BASE,
        days: Number(days),
        scheduled,
        unscheduled,
        done,
        technicians: assign ? (technicians ?? []) : [],
      });
      toast(`Dodano zleceń testowych: ${made}`);
    });
    setBusy(false);
  };

  const removeAll = async () => {
    const ok = await confirm({
      title: `Usunąć zlecenia testowe (${existing})?`,
      message: 'Wszystkie zlecenia oznaczone TEST, w każdym regionie, trafią do kosza razem z zabiegami. Prawdziwe zlecenia zostają.',
      confirmLabel: 'Usuń testowe',
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    await run(async () => {
      const removed = await deleteTestOrders();
      toast(`Usunięto zleceń testowych: ${removed}`);
    });
    setBusy(false);
  };

  return (
    <Page title="Zlecenia testowe" back="/admin">
      <div className="notice notice-warn">
        <Icon name="alert" />
        <span>
          Trafiają na serwer jak prawdziwe i widzą je technicy regionu. Klient ma w nazwie „TEST”, telefon 000 xxx xxx
          i e-mail @example.com, więc żaden SMS ani e-mail do nikogo nie dojdzie.
        </span>
      </div>

      <Group title="Nowe zlecenia testowe">
        <div className="form group-pad">
          <Field label="Ile zleceń">
            <Chips value={count} onChange={setCount} options={TEST_COUNTS.map((c) => ({ value: String(c), label: String(c) }))} />
          </Field>
          <Field label="Region" hint="Zlecenia powstają w regionie, w którym pracuje ten telefon.">
            <input value={regionName} readOnly />
          </Field>
          <Field label="Miejscowość adresów">
            <input value={city} onChange={(e) => setCity(e.target.value)} />
          </Field>
          <Field label="Terminy w ciągu">
            <Chips value={days} onChange={setDays} options={TEST_DAYS.map((d) => ({ value: String(d), label: `${d} dni` }))} />
          </Field>
          <label className="check">
            <input type="checkbox" checked={scheduled} onChange={(e) => setScheduled(e.target.checked)} />
            Umówione z terminem (8:00–17:30)
          </label>
          <label className="check">
            <input type="checkbox" checked={unscheduled} onChange={(e) => setUnscheduled(e.target.checked)} />
            Bez terminu: technik umawia sam
          </label>
          <label className="check">
            <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} />
            Wykonane wczoraj i dziś, z płatnością (do raportów)
          </label>
          <label className="check">
            <input type="checkbox" checked={assign} onChange={(e) => setAssign(e.target.checked)} />
            Przydziel losowo technikom regionu
          </label>
          {assign && technicians !== null && technicians.length === 0 && (
            <p className="field-hint">W regionie nie ma jeszcze techników (albo brak internetu): zlecenia będą bez przydziału.</p>
          )}
          {planned === 0 && <p className="field-hint">Zaznacz, co ma się znaleźć w zleceniach.</p>}
          <button type="button" className="btn btn-primary btn-block" disabled={busy || planned === 0} onClick={() => void generate()}>
            {busy ? 'Chwileczkę…' : `Wygeneruj ${planned || n} zleceń`}
          </button>
        </div>
      </Group>

      <Group title="Zlecenia testowe w firmie">
        <div className="form group-pad">
          <p>{existing ? `Zleceń testowych: ${existing}` : 'Nie ma zleceń testowych.'}</p>
          {Boolean(existing) && (
            <>
              <button type="button" className="btn btn-danger btn-block" disabled={busy} onClick={() => void removeAll()}>
                <Icon name="trash" /> Usuń wszystkie zlecenia testowe
              </button>
              <p className="field-hint">Trafią do kosza razem z zabiegami. Prawdziwe zlecenia zostają.</p>
            </>
          )}
        </div>
      </Group>
    </Page>
  );
}
