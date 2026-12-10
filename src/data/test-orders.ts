// Zlecenia testowe dla admina: losowe, ale wiarygodne dane do sprawdzania aplikacji (listy, kalendarz, raporty).
// Telefon 000 xxx xxx i e-mail @example.com nie należą do nikogo, więc żaden SMS ani e-mail nie trafi do obcej osoby.
// Każde zlecenie ma znacznik `test` i „TEST” w nazwie klienta, a jeden przycisk usuwa je wszystkie do kosza.
import { addDays, todayWarsaw } from '../lib/dates';
import { db, writeTransaction } from './db';
import { methodNames } from './methods';
import { createOrder, deleteOrder, orders, visits, type OrderDraft, type PlannedVisit } from './orders';
import { getProfile } from './settings';
import type { BuildingType, InvoiceType, Order, PayMethod, PestCategory, TreatmentMethod, Visit } from './types';

export type Rng = () => number;

export const TEST_PREFIX = 'TEST';
export const TEST_COUNTS = [5, 10, 20] as const;
export const TEST_DAYS = [7, 14, 30] as const;

export interface TestPerson {
  id: string;
  name: string;
}

export interface TestOrderOptions {
  count: number;
  city: string;
  /** Na ile dni do przodu losować terminy. */
  days: number;
  scheduled: boolean;
  unscheduled: boolean;
  /** Zabiegi wykonane wczoraj i dziś, z płatnością (do raportów). */
  done: boolean;
  /** Technicy regionu do losowego przydziału; pusta lista: bez przydziału. */
  technicians: TestPerson[];
}

export type TestKind = 'umowione' | 'bez_terminu' | 'wykonane';

const FIRST = ['Anna', 'Maria', 'Katarzyna', 'Ewa', 'Agnieszka', 'Magdalena', 'Joanna', 'Piotr', 'Krzysztof', 'Tomasz', 'Paweł', 'Marek', 'Michał', 'Jan', 'Andrzej', 'Zofia'];
const LAST_F = ['Kowalska', 'Nowak', 'Wiśniewska', 'Wójcik', 'Kamińska', 'Lewandowska', 'Zielińska', 'Szymańska', 'Woźniak', 'Dąbrowska'];
const LAST_M = ['Kowalski', 'Nowak', 'Wiśniewski', 'Wójcik', 'Kamiński', 'Lewandowski', 'Zieliński', 'Szymański', 'Woźniak', 'Dąbrowski'];
const FIRMS = ['Kamiński Sp. z o.o.', 'Bar Pod Lipą', 'Piekarnia Złoty Kłos', 'Wspólnota Mieszkaniowa Słoneczna 8', 'Hotel Centrum', 'Szkoła Podstawowa nr 12', 'Restauracja Smak'];
const STREETS = ['Lipowa', 'Polna', 'Słoneczna', 'Kwiatowa', 'Leśna', 'Ogrodowa', 'Szkolna', 'Krótka', 'Długa', 'Parkowa', 'Mickiewicza', 'Kościuszki', 'Sienkiewicza', 'Piłsudskiego', 'Klonowa', 'Brzozowa'];
const PESTS: PestCategory[] = ['karaluchy', 'karaluchy', 'pluskwy', 'pluskwy', 'chrzaszczowate', 'pchly', 'gryzonie', 'inne'];
const OTHER_PESTS = ['Mrówki faraona', 'Rybiki cukrowe', 'Osy w stropodachu', 'Mole spożywcze'];
const METHODS: Record<PestCategory, TreatmentMethod[]> = {
  karaluchy: ['oprysk', 'zelowanie', 'ulv'],
  chrzaszczowate: ['oprysk', 'ulv'],
  pluskwy: ['oprysk', 'ulv', 'parowanie'],
  pchly: ['oprysk', 'ulv'],
  gryzonie: ['inne'],
  inne: ['oprysk', 'zelowanie'],
};
const DESCRIPTIONS: Record<PestCategory, string[]> = {
  karaluchy: ['Karaluchy w kuchni od miesiąca, widać je wieczorem przy zlewie.', 'Prusaki w łazience i kuchni, sąsiedzi też mają.'],
  chrzaszczowate: ['Chrząszcze w szafkach z jedzeniem.', 'Małe chrząszcze przy oknach i w spiżarni.'],
  pluskwy: ['Pogryzienia rano, ślady na materacu w sypialni.', 'Pluskwy w łóżku i za listwami, po powrocie z wakacji.'],
  pchly: ['Pchły po kocie, gryzą w salonie.', 'Pchły w całym mieszkaniu po wyprowadzce lokatora.'],
  gryzonie: ['Szczury w piwnicy i przy śmietniku.', 'Myszy w garażu, pogryzione worki.'],
  inne: ['Owady w kuchni, klient nie wie jakie.', 'Gniazdo pod dachem, owady wlatują do pokoju.'],
};
const ACCESS = ['', '', 'Domofon nie działa, dzwonić.', 'Klucz u sąsiada pod 2.', 'Wejście od podwórka.', 'Brama na kod 1234.'];
const PINK_NOTES = ['Agresywny pies w mieszkaniu.', 'Klient nie otwiera bez telefonu.', 'Trudny klient, wszystko dokładnie tłumaczyć.'];
const PHONE_LABELS = ['tata', 'żona', 'syn', 'tutaj dzwonić'];
/** Pierwsze cyfry kodów pocztowych większych miast; inne miejscowości bez kodu. */
const POSTAL: Record<string, string> = {
  Łódź: '9', Warszawa: '0', Gdańsk: '80', Gdynia: '81', Sopot: '81', Kraków: '3', Poznań: '6', Wrocław: '5',
  Katowice: '40', Szczecin: '7', Bydgoszcz: '85', Lublin: '20', Białystok: '15', Toruń: '87', Kielce: '25',
  Rzeszów: '35', Olsztyn: '10', Opole: '45', 'Zielona Góra': '65', Częstochowa: '42', Radom: '26',
};
const PAYS: PayMethod[] = ['gotowka', 'gotowka', 'blik', 'przelew', 'gotowka_blik'];
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

const pick = <T,>(rng: Rng, list: readonly T[]): T => list[Math.floor(rng() * list.length) % list.length];
const int = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
const digits = (rng: Rng, n: number) => Array.from({ length: n }, () => String(int(rng, 0, 9))).join('');

/** Telefon testowy: zaczyna się od 000, więc nie istnieje (SMS nigdzie nie dojdzie), a 6 losowych cyfr odróżnia zlecenia. */
export const testPhone = (rng: Rng) => `000 ${digits(rng, 3)} ${digits(rng, 3)}`;

/** NIP z poprawną sumą kontrolną (zapis zlecenia z fakturą VAT go wymaga), zaczynający się od 000, czyli niewydany. */
export function testNip(rng: Rng): string {
  const weights = [6, 5, 7, 2, 3, 4, 5, 6, 7];
  for (;;) {
    const body = `000${digits(rng, 6)}`;
    const check = weights.reduce((sum, w, i) => sum + w * Number(body[i]), 0) % 11;
    if (check < 10) return `${body}${check}`;
  }
}

const ascii = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '');

/** Losowe dane zlecenia testowego. Bez zapisu: tylko treść, żeby dało się ją sprawdzić w testach. */
export function testOrderDraft(rng: Rng, city: string): OrderDraft {
  const firm = rng() < 0.2;
  const female = rng() < 0.55;
  const person = `${pick(rng, FIRST.slice(0, female ? 7 : FIRST.length))} ${pick(rng, female ? LAST_F : LAST_M)}`;
  const client = firm ? pick(rng, FIRMS) : person;
  const building: BuildingType = firm ? 'blok' : pick(rng, ['blok', 'blok', 'dom', 'blizniak'] as BuildingType[]);
  const pest = pick(rng, PESTS);
  const methods = [...new Set([pick(rng, METHODS[pest]), ...(rng() < 0.4 ? [pick(rng, METHODS[pest])] : [])])];
  const invoice: InvoiceType = firm ? 'vat' : pick(rng, ['brak', 'brak', 'paragon', 'paragon', 'imienna'] as InvoiceType[]);
  const low = int(rng, 15, 45) * 1000;
  const prefix = POSTAL[city.trim()] ?? '';
  const postalCode = prefix ? `${(prefix + digits(rng, 2)).slice(0, 2)}-${digits(rng, 3)}` : '';
  const pink = rng() < 0.12;
  const phones = [{ number: testPhone(rng), label: '' }];
  if (rng() < 0.25) phones.push({ number: testPhone(rng), label: pick(rng, PHONE_LABELS) });
  return {
    building,
    street: `ul. ${pick(rng, STREETS)}`,
    houseNo: String(int(rng, 1, 120)),
    flatNo: building === 'blok' ? String(int(rng, 1, 80)) : '',
    floor: building === 'blok' ? String(int(rng, 0, 10)) : '',
    staircase: building === 'blok' && rng() < 0.3 ? pick(rng, ['A', 'B', 'C']) : '',
    postalCode,
    city: city.trim(),
    access: pick(rng, ACCESS),
    pest,
    pestOther: pest === 'inne' ? pick(rng, OTHER_PESTS) : '',
    description: `${TEST_PREFIX}: ${pick(rng, DESCRIPTIONS[pest])}`,
    areaM2: building === 'blok' ? int(rng, 30, 90) : int(rng, 80, 200),
    priceMin: low,
    priceMax: rng() < 0.3 ? low : low + int(rng, 5, 15) * 1000,
    invoice,
    ...(invoice === 'imienna' ? { invoiceVat: rng() < 0.5 } : {}),
    ...(invoice === 'paragon' ? { receiptBy: rng() < 0.5 ? ('email' as const) : ('sms' as const) } : {}),
    clientName: `${TEST_PREFIX} ${client}`,
    email: `test.${ascii(client)}@example.com`,
    nip: invoice === 'vat' ? testNip(rng) : '',
    invoiceAddress: '',
    ...(invoice === 'vat' || invoice === 'imienna' ? { invoiceName: client } : {}),
    phones,
    pink,
    pinkNote: pink ? pick(rng, PINK_NOTES) : '',
    methods,
    protocol: firm || rng() < 0.15,
    test: true,
  };
}

/** Rodzaje zleceń po kolei: równo z zaznaczonych, żeby przy 5 zleceniach był każdy rodzaj. */
export function testKinds(options: Pick<TestOrderOptions, 'count' | 'scheduled' | 'unscheduled' | 'done'>): TestKind[] {
  const chosen: TestKind[] = [
    ...(options.scheduled ? (['umowione'] as const) : []),
    ...(options.unscheduled ? (['bez_terminu'] as const) : []),
    ...(options.done ? (['wykonane'] as const) : []),
  ];
  if (!chosen.length) return [];
  return Array.from({ length: options.count }, (_, i) => chosen[i % chosen.length]);
}

/** Termin w godzinach pracy (8:00–17:30) w ciągu najbliższych `days` dni, od jutra. */
export function testStart(rng: Rng, today: string, days: number): string {
  const day = addDays(today, int(rng, 1, Math.max(1, days)));
  return `${day}T${String(pick(rng, HOURS)).padStart(2, '0')}:${rng() < 0.5 ? '00' : '30'}`;
}

/** Tworzy zlecenia testowe w regionie tego telefonu. Zwraca, ile powstało. */
export async function generateTestOrders(options: TestOrderOptions, rng: Rng = Math.random): Promise<number> {
  const kinds = testKinds(options);
  const me = await getProfile();
  const today = todayWarsaw();
  for (const kind of kinds) {
    const draft = testOrderDraft(rng, options.city);
    const duration = pick(rng, [60, 60, 90, 120]);
    const doneDay = rng() < 0.5 ? today : addDays(today, -1);
    const plan: PlannedVisit =
      kind === 'bez_terminu'
        ? { start: null, durationMin: duration }
        : { start: kind === 'wykonane' ? `${doneDay}T${String(pick(rng, HOURS.slice(0, 6))).padStart(2, '0')}:00` : testStart(rng, today, options.days), durationMin: duration };
    const { order, visits: [visit] } = await createOrder(draft, plan, null);
    const tech = options.technicians.length ? pick(rng, options.technicians) : null;
    await writeTransaction([db.orders, db.visits], async () => {
      const patch: Partial<Visit> = tech
        ? { assignedId: tech.id, assignedName: tech.name, assignedAt: new Date().toISOString(), assignedById: me.userId, assignedBy: me.name }
        : {};
      if (kind === 'wykonane') Object.assign(patch, doneVisit(rng, order, visit, doneDay, tech ?? { id: me.userId ?? '', name: me.name }));
      if (Object.keys(patch).length) await visits.update(visit.id, patch);
      if (kind === 'wykonane') await orders.update(order.id, { closed: true });
    });
  }
  return kinds.length;
}

/** Pola zabiegu wykonanego: płatność w widełkach, wykonane metody i technik, który go rozliczył. */
function doneVisit(rng: Rng, order: Order, visit: Visit, day: string, tech: TestPerson): Partial<Visit> {
  const amount = Math.round(((order.priceMin ?? 30000) + rng() * ((order.priceMax ?? order.priceMin ?? 30000) - (order.priceMin ?? 30000))) / 1000) * 1000;
  const payMethod: PayMethod = order.invoice === 'vat' ? 'przelew' : pick(rng, PAYS);
  const start = visit.start ?? `${day}T10:00`;
  const startedAt = new Date(`${start}:00`).toISOString();
  const finishedAt = new Date(new Date(startedAt).getTime() + visit.durationMin * 60_000).toISOString();
  return {
    status: 'wykonany',
    technicianId: tech.id || null,
    technicianName: tech.name,
    startedAt,
    finishedAt,
    doneOn: day,
    payMethod,
    amount,
    ...(payMethod === 'gotowka_blik' ? { blikPart: Math.round(amount / 2000) * 1000 } : {}),
    treatments: methodNames(order),
    findings: `${TEST_PREFIX}: zabieg testowy.`,
  };
}

/** Zlecenia testowe w całej firmie (nieusunięte). */
export async function testOrders(): Promise<Order[]> {
  return (await orders.allRegions()).filter((o) => o.test);
}

/** Usuwa wszystkie zlecenia testowe do kosza, razem z zabiegami i zdjęciami. Zwraca, ile usunięto. */
export async function deleteTestOrders(): Promise<number> {
  const list = await testOrders();
  for (const order of list) await deleteOrder(order.id);
  return list.length;
}
