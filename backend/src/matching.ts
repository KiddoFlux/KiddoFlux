import {
  COORDONATE_SCOALA,
  CURSE_MAX,
  DURATA_PRELUARE_MIN,
  INALTIME_SCAUN_AUTO_CM,
  MAX_COPII_IN_MASINA,
  OCOL_MAX_MINUTE,
  ORA_LIMITA_SCOALA,
  ORA_PLECARE_DUPA_AMIAZA,
  RAZA_MAXIMA_POTRIVIRE_METRI,
  VITEZA_MEDIE_URBANA_KMH,
} from './constants';
import { rezolvaCoordonateParinte } from './data/coordonate';
import { extrageCopiiProfil } from './scaunAuto';
import type {
  Coordonate,
  CopilCursa,
  CursaDisponibila,
  CursaGrup,
  DirectieCursa,
  Disponibilitate,
  OprireCursa,
  ProfilParinte,
  ZiSaptamana,
} from './types';

const RAZA_PAMANT_METRI = 6_371_000;
const MINUTE_PE_ZI = 24 * 60;
const ZILE_SAPTAMANA: readonly ZiSaptamana[] = [
  'luni',
  'marți',
  'miercuri',
  'joi',
  'vineri',
];
const DIRECTII: readonly DirectieCursa[] = ['spreScoala', 'spreCasa'];

export type SlotPotrivire = {
  data: string;
  zi: ZiSaptamana;
  directie: DirectieCursa;
};

export type CopilEligibil = CopilCursa & {
  coordonate: Coordonate;
  adresa: string;
  prenumeParinte: string;
};

export type CandidatSofer = {
  parinte: ProfilParinte;
  coordonate: Coordonate;
  locuriMaxime: number;
  locuriScaunCopii: number;
  oraPlecarePreferata?: string;
  oraSosirePreferata?: string;
};

export type CopilNealocat = {
  copilId: string;
  parinteId: string;
  prenume: string;
  data: string;
  zi: ZiSaptamana;
  directie: DirectieCursa;
  motiv: string;
};

export type OptiuniPotrivire = {
  /** Data zilei de luni a saptamanii ("YYYY-MM-DD"). Implicit lunea saptamanii curente. */
  luneaSaptamanii?: string;
  /** Coordonatele destinației (școala). */
  coordonateScoala?: Coordonate;
  /** Limita maxima de copii transportati per masina (inclusiv copiii soferului). */
  maxCopiiPerMasina?: number;
  /** Limita maxima de curse pe saptamana atribuite unui parinte. */
  curseMaximePerParinte?: number;
  /** Ocol maxim admis fata de traseul direct al soferului spre scoala (minute). */
  ocolMaxMinute?: number;
  /** Raza maxima intre casa soferului si casa copilului (metri). */
  razaMaximaMetri?: number;
  /** Viteza medie urbana folosita la estimarea timpilor (km/h). */
  vitezaMedieKmh?: number;
  /** Minute adaugate pentru fiecare oprire intermediara de preluare/lasare. */
  durataPreluareMin?: number;
  /** Ora tinta de sosire la poarta scolii dimineata ("HH:mm"). */
  oraLimitaScoala?: string;
  /** Ora tinta de plecare de la scoala dupa-amiaza ("HH:mm"). */
  oraPlecareDupaAmiaza?: string;
  /** Daca true (implicit), exclude parintii fara consimtamant acordat. */
  necesitaConsimtamant?: boolean;
  /** Daca true, potriveste doar copii din aceeasi clasa cu copilul soferului. */
  gruparePeClasa?: boolean;
  /** Daca true (implicit), foloseste `zileDisponibile` cand parintele nu a publicat `Disponibilitate`. */
  folosesteZileImplicite?: boolean;
  /** Disponibilitati saptamanale publicate per `parinteId`. */
  disponibilitati?: readonly Disponibilitate[];
};

export type MetriciPotrivire = {
  totalCurse: number;
  totalAlocariCopii: number;
  distantaMediePreluareMetri: number;
  ocolTotalMinute: number;
  incarcareSoferi: Record<string, number>;
  diferentaEchitateMaxima: number;
  nealocatiUnici: number;
};

export type RezultatPotrivire = {
  saptamana: string;
  curse: CursaGrup[];
  nealocati: CopilNealocat[];
  metrici: MetriciPotrivire;
  avertismente: string[];
};

export type IntrarePotrivire = {
  profiluri: readonly ProfilParinte[];
  optiuni?: OptiuniPotrivire;
};

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Distanta Haversine in metri dintre doua perechi de coordonate geografice. */
export function distantaHaversineMetri(a: Coordonate, b: Coordonate): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * RAZA_PAMANT_METRI * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Estimeaza durata unei deplasari in minute, minim 1 minut pentru distante nenule. */
export function estimeazaMinuteCalatorie(
  distantaMetri: number,
  vitezaKmh = VITEZA_MEDIE_URBANA_KMH,
): number {
  if (distantaMetri <= 1) return 0;
  const ore = distantaMetri / 1000 / Math.max(vitezaKmh, 1);
  return Math.max(1, Math.round(ore * 60));
}

function oraLaMinute(ora: string): number {
  const [h, m] = ora.split(':').map(Number);
  return h * 60 + m;
}

function minuteLaOra(minuteTotale: number): string {
  const norm = ((Math.round(minuteTotale) % MINUTE_PE_ZI) + MINUTE_PE_ZI) % MINUTE_PE_ZI;
  const h = String(Math.floor(norm / 60)).padStart(2, '0');
  const m = String(norm % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function luneaSaptamaniiIso(referinta = new Date()): string {
  const zi = (referinta.getDay() + 6) % 7;
  const luni = new Date(referinta);
  luni.setDate(referinta.getDate() - zi);
  const an = luni.getFullYear();
  const luna = String(luni.getMonth() + 1).padStart(2, '0');
  const ziLuna = String(luni.getDate()).padStart(2, '0');
  return `${an}-${luna}-${ziLuna}`;
}

function adaugaZileIso(isoDate: string, zile: number): string {
  const [an, luna, zi] = isoDate.split('-').map(Number);
  const d = new Date(an, luna - 1, zi + zile);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Calculeaza lungimea totala a traseului `start -> opriri[0..k-1] -> end`.
 */
function lungimeTraseu<T extends { coordonate: Coordonate }>(
  start: Coordonate,
  opriri: readonly T[],
  end: Coordonate,
): number {
  if (opriri.length === 0) return distantaHaversineMetri(start, end);
  let total = distantaHaversineMetri(start, opriri[0].coordonate);
  for (let i = 0; i < opriri.length - 1; i++) {
    total += distantaHaversineMetri(opriri[i].coordonate, opriri[i + 1].coordonate);
  }
  total += distantaHaversineMetri(opriri[opriri.length - 1].coordonate, end);
  return total;
}

/**
 * Ordoneaza opririle intermediare folosind euristica "cel mai apropiat vecin"
 * urmata de imbunatatire locala 2-opt pentru minimizarea distantei totale.
 */
export function ordoneazaOpririOptim<T extends { coordonate: Coordonate }>(
  start: Coordonate,
  opriri: readonly T[],
  end: Coordonate,
): T[] {
  if (opriri.length <= 1) return [...opriri];

  // Pasul 1: Nearest Neighbor
  const ramase = [...opriri];
  const ordonate: T[] = [];
  let curent = start;

  while (ramase.length > 0) {
    let bestIdx = 0;
    let bestDist = distantaHaversineMetri(curent, ramase[0].coordonate);
    for (let i = 1; i < ramase.length; i++) {
      const dist = distantaHaversineMetri(curent, ramase[i].coordonate);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    const ales = ramase.splice(bestIdx, 1)[0];
    ordonate.push(ales);
    curent = ales.coordonate;
  }

  // Pasul 2: 2-opt local search
  if (ordonate.length >= 3) {
    let imbunatatit = true;
    while (imbunatatit) {
      imbunatatit = false;
      let distantaCurenta = lungimeTraseu(start, ordonate, end);
      for (let i = 0; i < ordonate.length - 1; i++) {
        for (let j = i + 1; j < ordonate.length; j++) {
          const candidat = [
            ...ordonate.slice(0, i),
            ...ordonate.slice(i, j + 1).reverse(),
            ...ordonate.slice(j + 1),
          ];
          const distCandidat = lungimeTraseu(start, candidat, end);
          if (distCandidat + 0.5 < distantaCurenta) {
            ordonate.splice(0, ordonate.length, ...candidat);
            distantaCurenta = distCandidat;
            imbunatatit = true;
          }
        }
      }
    }
  }

  return ordonate;
}

function extrageCopiiEligibili(
  profil: ProfilParinte,
  coordonateScoala: Coordonate,
): CopilEligibil[] {
  const coord = rezolvaCoordonateParinte(
    profil.id,
    profil.coordonate,
    coordonateScoala,
  );
  const copii = extrageCopiiProfil(profil);
  return copii.map((copil, idx) => ({
    id: idx === 0 ? `copil-${profil.id}` : `copil-${profil.id}-${idx + 1}`,
    parinteId: profil.id,
    prenume: copil.prenume,
    initiala: copil.prenume.charAt(0).toUpperCase(),
    clasa: copil.clasa,
    necesitaScaunAuto: copil.inaltimeCm < INALTIME_SCAUN_AUTO_CM,
    coordonate: coord,
    adresa: profil.adresaAcasa,
    prenumeParinte: profil.prenume,
  }));
}

type ConfigNormalizata = Required<
  Omit<OptiuniPotrivire, 'disponibilitati'>
> & {
  disponibilitatiMap: Map<string, Disponibilitate>;
};

function normalizeazaOptiuni(optiuni?: OptiuniPotrivire): ConfigNormalizata {
  const disponibilitatiMap = new Map<string, Disponibilitate>();
  for (const d of optiuni?.disponibilitati ?? []) {
    disponibilitatiMap.set(d.parinteId, d);
  }
  return {
    luneaSaptamanii: optiuni?.luneaSaptamanii ?? luneaSaptamaniiIso(),
    coordonateScoala: optiuni?.coordonateScoala ?? COORDONATE_SCOALA,
    maxCopiiPerMasina: optiuni?.maxCopiiPerMasina ?? MAX_COPII_IN_MASINA,
    curseMaximePerParinte: optiuni?.curseMaximePerParinte ?? CURSE_MAX,
    ocolMaxMinute: optiuni?.ocolMaxMinute ?? OCOL_MAX_MINUTE,
    razaMaximaMetri: optiuni?.razaMaximaMetri ?? RAZA_MAXIMA_POTRIVIRE_METRI,
    vitezaMedieKmh: optiuni?.vitezaMedieKmh ?? VITEZA_MEDIE_URBANA_KMH,
    durataPreluareMin: optiuni?.durataPreluareMin ?? DURATA_PRELUARE_MIN,
    oraLimitaScoala: optiuni?.oraLimitaScoala ?? ORA_LIMITA_SCOALA,
    oraPlecareDupaAmiaza:
      optiuni?.oraPlecareDupaAmiaza ?? ORA_PLECARE_DUPA_AMIAZA,
    necesitaConsimtamant: optiuni?.necesitaConsimtamant ?? true,
    gruparePeClasa: optiuni?.gruparePeClasa ?? false,
    folosesteZileImplicite: optiuni?.folosesteZileImplicite ?? true,
    disponibilitatiMap,
  };
}

function gasesteDisponibilitateSlot(
  parinte: ProfilParinte,
  slot: SlotPotrivire,
  cfg: ConfigNormalizata,
): CursaDisponibila | null {
  const plan = cfg.disponibilitatiMap.get(parinte.id);
  if (plan) {
    return (
      plan.curse.find(
        (c) =>
          (c.data === slot.data || c.zi === slot.zi) &&
          c.directie === slot.directie,
      ) ?? null
    );
  }
  if (!cfg.folosesteZileImplicite) return null;
  if (!parinte.zileDisponibile.includes(slot.zi)) return null;

  return {
    data: slot.data,
    zi: slot.zi,
    directie: slot.directie,
    oraPlecare:
      slot.directie === 'spreScoala' ? '07:35' : cfg.oraPlecareDupaAmiaza,
    oraSosire:
      slot.directie === 'spreScoala' ? cfg.oraLimitaScoala : '15:00',
    locuriDisponibile: Math.max(0, parinte.vehicul.numarLocuri - 1),
  };
}

function numaraSloturiDisponibile(
  parinte: ProfilParinte,
  sloturi: readonly SlotPotrivire[],
  cfg: ConfigNormalizata,
): number {
  let count = 0;
  for (const slot of sloturi) {
    if (gasesteDisponibilitateSlot(parinte, slot, cfg)) count++;
  }
  return count;
}

function poateTransportaCopil(
  sofer: CandidatSofer,
  copil: CopilEligibil,
  alocatiCurenti: readonly CopilEligibil[],
  clasePermise: ReadonlySet<string> | null,
  cfg: ConfigNormalizata,
): boolean {
  if (alocatiCurenti.length >= sofer.locuriMaxime) return false;

  if (copil.necesitaScaunAuto) {
    const scauneOcupate = alocatiCurenti.filter((c) => c.necesitaScaunAuto).length;
    if (scauneOcupate >= sofer.locuriScaunCopii) return false;
  }

  if (clasePermise && !clasePermise.has(copil.clasa)) {
    return false;
  }

  const dist = distantaHaversineMetri(sofer.coordonate, copil.coordonate);
  if (dist > cfg.razaMaximaMetri) return false;

  // Verificam ocolul estimat pe traseu odata cu adaugarea acestui copil
  if (copil.parinteId !== sofer.parinte.id) {
    const opririUnice = grupeazaOpririFamilii([...alocatiCurenti, copil], sofer.parinte.id);
    const start =
      cfg.coordonateScoala;
    const ordonate = ordoneazaOpririOptim(sofer.coordonate, opririUnice, start);
    const distantaDirecta = distantaHaversineMetri(sofer.coordonate, start);
    const distantaCuOcol = lungimeTraseu(sofer.coordonate, ordonate, start);
    const minDirect = estimeazaMinuteCalatorie(distantaDirecta, cfg.vitezaMedieKmh);
    const minCuOcol =
      estimeazaMinuteCalatorie(distantaCuOcol, cfg.vitezaMedieKmh) +
      ordonate.length * cfg.durataPreluareMin;
    if (minCuOcol - minDirect > cfg.ocolMaxMinute) return false;
  }

  return true;
}

type OprireFamilie = {
  parinteId: string;
  prenumeParinte: string;
  adresa: string;
  coordonate: Coordonate;
  copilIds: string[];
};

function grupeazaOpririFamilii(
  copii: readonly CopilEligibil[],
  soferId: string,
): OprireFamilie[] {
  const map = new Map<string, OprireFamilie>();
  for (const copil of copii) {
    if (copil.parinteId === soferId) continue;
    const existent = map.get(copil.parinteId);
    if (existent) {
      existent.copilIds.push(copil.id);
    } else {
      map.set(copil.parinteId, {
        parinteId: copil.parinteId,
        prenumeParinte: copil.prenumeParinte,
        adresa: copil.adresa,
        coordonate: copil.coordonate,
        copilIds: [copil.id],
      });
    }
  }
  return Array.from(map.values());
}

function construiesteCursaGrup(
  slot: SlotPotrivire,
  sofer: CandidatSofer,
  copiiAlocati: readonly CopilEligibil[],
  cfg: ConfigNormalizata,
): { cursa: CursaGrup; distantaMedieCopii: number } {
  const scoala = cfg.coordonateScoala;
  const esteDimineata = slot.directie === 'spreScoala';
  const opririFamilii = grupeazaOpririFamilii(copiiAlocati, sofer.parinte.id);

  const startCoord = esteDimineata ? sofer.coordonate : scoala;
  const endCoord = esteDimineata ? scoala : sofer.coordonate;
  const ordonate = ordoneazaOpririOptim(startCoord, opririFamilii, endCoord);

  const distantaTotalaMetri = Math.round(lungimeTraseu(startCoord, ordonate, endCoord));
  const distantaDirectaMetri = distantaHaversineMetri(sofer.coordonate, scoala);
  const minuteDirect = estimeazaMinuteCalatorie(distantaDirectaMetri, cfg.vitezaMedieKmh);

  // Calculam timpii pe fiecare segment
  const segmenteMin: number[] = [];
  let prevCoord = startCoord;
  for (const oprire of ordonate) {
    segmenteMin.push(
      estimeazaMinuteCalatorie(
        distantaHaversineMetri(prevCoord, oprire.coordonate),
        cfg.vitezaMedieKmh,
      ),
    );
    prevCoord = oprire.coordonate;
  }
  segmenteMin.push(
    estimeazaMinuteCalatorie(
      distantaHaversineMetri(prevCoord, endCoord),
      cfg.vitezaMedieKmh,
    ),
  );

  const minuteCondusTotal = segmenteMin.reduce((a, b) => a + b, 0);
  const minuteStationare = ordonate.length * cfg.durataPreluareMin;
  const durataTotalaMin = Math.max(1, minuteCondusTotal + minuteStationare);
  const ocolMinute = Math.max(0, durataTotalaMin - minuteDirect);

  let oraPlecareMin: number;
  let oraSosireMin: number;

  if (esteDimineata) {
    oraSosireMin = oraLaMinute(sofer.oraSosirePreferata ?? cfg.oraLimitaScoala);
    oraPlecareMin = oraSosireMin - durataTotalaMin;
  } else {
    oraPlecareMin = oraLaMinute(sofer.oraPlecarePreferata ?? cfg.oraPlecareDupaAmiaza);
    oraSosireMin = oraPlecareMin + durataTotalaMin;
  }

  let cursorMin = oraPlecareMin;
  const opririFinale: OprireCursa[] = ordonate.map((oprire, idx) => {
    cursorMin += segmenteMin[idx];
    const oraEstimata = minuteLaOra(cursorMin);
    cursorMin += cfg.durataPreluareMin;
    return {
      parinteId: oprire.parinteId,
      prenumeParinte: oprire.prenumeParinte,
      adresa: oprire.adresa,
      lat: oprire.coordonate.lat,
      lng: oprire.coordonate.lng,
      oraEstimata,
      distantaMetri: Math.round(
        distantaHaversineMetri(sofer.coordonate, oprire.coordonate),
      ),
      copilIds: oprire.copilIds,
    };
  });

  const copiiExterni = copiiAlocati.filter((c) => c.parinteId !== sofer.parinte.id);
  const distantaMedieCopii =
    copiiExterni.length > 0
      ? copiiExterni.reduce(
          (acc, c) => acc + distantaHaversineMetri(sofer.coordonate, c.coordonate),
          0,
        ) / copiiExterni.length
      : 0;

  const copiiCursa: CopilCursa[] = copiiAlocati.map((c) => ({
    id: c.id,
    parinteId: c.parinteId,
    prenume: c.prenume,
    initiala: c.initiala,
    clasa: c.clasa,
    necesitaScaunAuto: c.necesitaScaunAuto,
  }));

  const slotSlug = esteDimineata ? 'morning' : 'afternoon';

  return {
    cursa: {
      id: `${slot.data}-${slotSlug}-${sofer.parinte.id}`,
      grupId: `${slot.data}-${slotSlug}-${sofer.parinte.id}`,
      data: slot.data,
      zi: slot.zi,
      directie: slot.directie,
      oraPlecare: minuteLaOra(oraPlecareMin),
      oraSosire: minuteLaOra(oraSosireMin),
      soferId: sofer.parinte.id,
      soferNume: sofer.parinte.numeComplet,
      soferPrenume: sofer.parinte.prenume,
      soferTelefon: sofer.parinte.telefon,
      soferMasina: `${sofer.parinte.vehicul.marca} ${sofer.parinte.vehicul.model} (${sofer.parinte.vehicul.culoare})`,
      locuriTotale: sofer.locuriMaxime,
      locuriOcupate: copiiCursa.length,
      copii: copiiCursa,
      opriri: opririFinale,
      distantaTotalaMetri,
      ocolMinute,
      necesitaInlocuitor: false,
    },
    distantaMedieCopii,
  };
}

/**
 * Potriveste soferii disponibili intr-un singur slot cu cei mai apropiati copii disponibili,
 * respectand capacitatea masinii, scaunele auto (< 135 cm), echitatea si raza/ocolul maxim.
 */
export function potrivesteCurseSlot(
  slot: SlotPotrivire,
  copiiDisponibili: readonly CopilEligibil[],
  candidatiSoferi: readonly CandidatSofer[],
  incarcareSoferi: Record<string, number>,
  sloturiDisponibilePerSofer: ReadonlyMap<string, number>,
  cfg: ConfigNormalizata,
): {
  curse: CursaGrup[];
  nealocati: CopilNealocat[];
  distantePreluare: number[];
} {
  const ramasi = [...copiiDisponibili];
  const soferiNeutilizati = new Map(
    candidatiSoferi.map((s) => [s.parinte.id, s]),
  );
  const curse: CursaGrup[] = [];
  const distantePreluare: number[] = [];

  const scorEchitate = (soferId: string) => {
    const conduse = incarcareSoferi[soferId] ?? 0;
    const disponibile = Math.max(1, sloturiDisponibilePerSofer.get(soferId) ?? 1);
    return conduse / disponibile;
  };

  while (ramasi.length > 0 && soferiNeutilizati.size > 0) {
    // Prioritizam copiii care au nevoie de scaun auto (constrangerea cea mai stricta),
    // apoi in ordine determinista dupa distanta fata de scoala si id.
    ramasi.sort((a, b) => {
      if (a.necesitaScaunAuto !== b.necesitaScaunAuto) {
        return a.necesitaScaunAuto ? -1 : 1;
      }
      return a.id.localeCompare(b.id);
    });

    let seedChildIdx = -1;
    let bestDriver: CandidatSofer | null = null;

    for (let i = 0; i < ramasi.length; i++) {
      const seed = ramasi[i];
      const eligibiliPentruSeed = Array.from(soferiNeutilizati.values()).filter(
        (s) => {
          const clasePermise = cfg.gruparePeClasa
            ? new Set(extrageCopiiProfil(s.parinte).map((c) => c.clasa))
            : null;
          return (
            (incarcareSoferi[s.parinte.id] ?? 0) < cfg.curseMaximePerParinte &&
            poateTransportaCopil(s, seed, [], clasePermise, cfg)
          );
        },
      );

      if (eligibiliPentruSeed.length === 0) continue;

      eligibiliPentruSeed.sort((a, b) => {
        const diffLoad = scorEchitate(a.parinte.id) - scorEchitate(b.parinte.id);
        if (Math.abs(diffLoad) > 1e-6) return diffLoad;

        const diffCount =
          (incarcareSoferi[a.parinte.id] ?? 0) -
          (incarcareSoferi[b.parinte.id] ?? 0);
        if (diffCount !== 0) return diffCount;

        const distA = distantaHaversineMetri(a.coordonate, seed.coordonate);
        const distB = distantaHaversineMetri(b.coordonate, seed.coordonate);
        if (Math.abs(distA - distB) > 1) return distA - distB;

        return a.parinte.id.localeCompare(b.parinte.id);
      });

      seedChildIdx = i;
      bestDriver = eligibiliPentruSeed[0];
      break;
    }

    if (!bestDriver || seedChildIdx === -1) {
      break;
    }

    soferiNeutilizati.delete(bestDriver.parinte.id);
    const clasePermise = cfg.gruparePeClasa
      ? new Set(extrageCopiiProfil(bestDriver.parinte).map((c) => c.clasa))
      : null;

    const alocati: CopilEligibil[] = [];

    // 1. Alocam propriii copii ai soferului mai intai (daca sunt inca nealocati si incap)
    const copiiProprii = ramasi.filter(
      (c) => c.parinteId === bestDriver!.parinte.id,
    );
    for (const copilPropriu of copiiProprii) {
      if (
        poateTransportaCopil(
          bestDriver,
          copilPropriu,
          alocati,
          clasePermise,
          cfg,
        )
      ) {
        alocati.push(copilPropriu);
        const idx = ramasi.findIndex((r) => r.id === copilPropriu.id);
        if (idx !== -1) ramasi.splice(idx, 1);
      }
    }

    // 2. Potrivim greedy cei mai apropiati copii disponibili fata de casa soferului
    while (alocati.length < bestDriver.locuriMaxime && ramasi.length > 0) {
      const candidatiCopii = ramasi
        .filter((c) =>
          poateTransportaCopil(bestDriver!, c, alocati, clasePermise, cfg),
        )
        .sort((a, b) => {
          // Daca mai sunt scaune speciale disponibile si avem copii ce necesita scaun in apropiere,
          // prioritizam mai intai distanta, iar la egalitate copilul cu scaun auto.
          const distA = distantaHaversineMetri(bestDriver!.coordonate, a.coordonate);
          const distB = distantaHaversineMetri(bestDriver!.coordonate, b.coordonate);
          if (Math.abs(distA - distB) > 5) return distA - distB;
          if (a.necesitaScaunAuto !== b.necesitaScaunAuto) {
            return a.necesitaScaunAuto ? -1 : 1;
          }
          return a.id.localeCompare(b.id);
        });

      if (candidatiCopii.length === 0) break;

      const ales = candidatiCopii[0];
      alocati.push(ales);
      if (ales.parinteId !== bestDriver.parinte.id) {
        distantePreluare.push(
          distantaHaversineMetri(bestDriver.coordonate, ales.coordonate),
        );
      }
      const idx = ramasi.findIndex((r) => r.id === ales.id);
      if (idx !== -1) ramasi.splice(idx, 1);
    }

    if (alocati.length === 0) {
      continue;
    }

    const { cursa } = construiesteCursaGrup(slot, bestDriver, alocati, cfg);
    curse.push(cursa);
    incarcareSoferi[bestDriver.parinte.id] =
      (incarcareSoferi[bestDriver.parinte.id] ?? 0) + 1;
  }

  const nealocati: CopilNealocat[] = ramasi.map((c) => ({
    copilId: c.id,
    parinteId: c.parinteId,
    prenume: c.prenume,
    data: slot.data,
    zi: slot.zi,
    directie: slot.directie,
    motiv: c.necesitaScaunAuto
      ? 'Niciun șofer disponibil cu scaun auto și locuri în raza maximă'
      : 'Niciun șofer disponibil cu locuri în raza maximă',
  }));

  return { curse, nealocati, distantePreluare };
}

/**
 * Genereaza programul complet pe o saptamana (10 sloturi: 5 zile x dimineata/dupa-amiaza),
 * potrivind parintii soferi cu cei mai apropiati copii eligibili si echilibrand rotatia.
 */
export function potrivesteCurseSaptamana({
  profiluri,
  optiuni,
}: IntrarePotrivire): RezultatPotrivire {
  const cfg = normalizeazaOptiuni(optiuni);
  const avertismente: string[] = [];

  const sloturi: SlotPotrivire[] = ZILE_SAPTAMANA.flatMap((zi, idxZi) => {
    const data = adaugaZileIso(cfg.luneaSaptamanii, idxZi);
    return DIRECTII.map((directie) => ({ data, zi, directie }));
  });

  const profiluriEligibile: ProfilParinte[] = [];
  const nealocatiConsimtamant: CopilNealocat[] = [];

  for (const profil of profiluri) {
    if (cfg.necesitaConsimtamant && !profil.consimtamant.acordat) {
      const copii = extrageCopiiEligibili(profil, cfg.coordonateScoala);
      for (const copil of copii) {
        nealocatiConsimtamant.push({
          copilId: copil.id,
          parinteId: profil.id,
          prenume: copil.prenume,
          data: cfg.luneaSaptamanii,
          zi: 'luni',
          directie: 'spreScoala',
          motiv: 'Lipsă consimțământ părinte',
        });
      }
      avertismente.push(
        `Părintele ${profil.numeComplet} (${profil.id}) nu are consimțământul acordat și a fost exclus din potrivire.`,
      );
      continue;
    }
    profiluriEligibile.push(profil);
  }

  const copiiEligibili: CopilEligibil[] = profiluriEligibile.flatMap((p) =>
    extrageCopiiEligibili(p, cfg.coordonateScoala),
  );

  const sloturiDisponibilePerSofer = new Map<string, number>();
  const incarcareSoferi: Record<string, number> = {};
  for (const p of profiluriEligibile) {
    incarcareSoferi[p.id] = 0;
    sloturiDisponibilePerSofer.set(p.id, numaraSloturiDisponibile(p, sloturi, cfg));
  }

  const toateCursele: CursaGrup[] = [];
  const totiNealocatii: CopilNealocat[] = [...nealocatiConsimtamant];
  const toateDistantelePreluare: number[] = [];

  for (const slot of sloturi) {
    const candidatiSlot: CandidatSofer[] = [];
    for (const profil of profiluriEligibile) {
      const disp = gasesteDisponibilitateSlot(profil, slot, cfg);
      if (!disp) continue;

      const locuriMaxime = Math.min(
        cfg.maxCopiiPerMasina,
        Math.max(0, profil.vehicul.numarLocuri - 1),
        disp.locuriDisponibile,
      );
      if (locuriMaxime <= 0) continue;

      candidatiSlot.push({
        parinte: profil,
        coordonate: rezolvaCoordonateParinte(
          profil.id,
          profil.coordonate,
          cfg.coordonateScoala,
        ),
        locuriMaxime,
        locuriScaunCopii: Math.min(profil.vehicul.locuriScaunCopii, locuriMaxime),
        oraPlecarePreferata: disp.oraPlecare,
        oraSosirePreferata: disp.oraSosire,
      });
    }

    const { curse, nealocati, distantePreluare } = potrivesteCurseSlot(
      slot,
      copiiEligibili,
      candidatiSlot,
      incarcareSoferi,
      sloturiDisponibilePerSofer,
      cfg,
    );

    toateCursele.push(...curse);
    totiNealocatii.push(...nealocati);
    toateDistantelePreluare.push(...distantePreluare);
  }

  const valoriIncarcare = Object.values(incarcareSoferi);
  const diferentaEchitateMaxima =
    valoriIncarcare.length > 0
      ? Math.max(...valoriIncarcare) - Math.min(...valoriIncarcare)
      : 0;

  const distantaMediePreluareMetri =
    toateDistantelePreluare.length > 0
      ? Math.round(
          toateDistantelePreluare.reduce((a, b) => a + b, 0) /
            toateDistantelePreluare.length,
        )
      : 0;

  const ocolTotalMinute = toateCursele.reduce(
    (acc, c) => acc + (c.ocolMinute ?? 0),
    0,
  );
  const totalAlocariCopii = toateCursele.reduce(
    (acc, c) => acc + c.copii.length,
    0,
  );
  const nealocatiUnici = new Set(totiNealocatii.map((n) => n.copilId)).size;

  return {
    saptamana: cfg.luneaSaptamanii,
    curse: toateCursele,
    nealocati: totiNealocatii,
    metrici: {
      totalCurse: toateCursele.length,
      totalAlocariCopii,
      distantaMediePreluareMetri,
      ocolTotalMinute,
      incarcareSoferi,
      diferentaEchitateMaxima,
      nealocatiUnici,
    },
    avertismente,
  };
}
