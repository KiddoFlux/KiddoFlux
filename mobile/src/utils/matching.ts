import {
  COORDONATE_PARINTI_DEMO,
  COORDONATE_SCOALA_DEMO,
} from '@/data/demoProfiluri';
import type { CopilCursa, CursaGrup, OprireCursa } from '@/types/cursa';
import type {
  CursaDisponibila,
  DirectieCursa,
  Disponibilitate,
} from '@/types/disponibilitate';
import type { Coordonate, ProfilParinte, ZiSaptamana } from '@/types/profil';
import { extrageCopiiProfil } from '@/utils/scaunAuto';

const RAZA_PAMANT_METRI = 6_371_000;
const MINUTE_PE_ZI = 24 * 60;
const INALTIME_SCAUN_AUTO_CM = 135;
const CURSE_MAX = 5;
const MAX_COPII_IN_MASINA = 4;
const OCOL_MAX_MINUTE = 6;
const RAZA_MAXIMA_POTRIVIRE_METRI = 3500;
const VITEZA_MEDIE_URBANA_KMH = 25;
const DURATA_PRELUARE_MIN = 1;
const ORA_LIMITA_SCOALA = '07:55';
const ORA_PLECARE_DUPA_AMIAZA = '14:30';

const ZILE_SAPTAMANA: readonly ZiSaptamana[] = [
  'luni',
  'marți',
  'miercuri',
  'joi',
  'vineri',
];
const DIRECTII: readonly DirectieCursa[] = ['spreScoala', 'spreCasa'];

export type OptiuniPotrivire = {
  luneaSaptamanii?: string;
  coordonateScoala?: Coordonate;
  maxCopiiPerMasina?: number;
  curseMaximePerParinte?: number;
  ocolMaxMinute?: number;
  razaMaximaMetri?: number;
  vitezaMedieKmh?: number;
  durataPreluareMin?: number;
  oraLimitaScoala?: string;
  oraPlecareDupaAmiaza?: string;
  necesitaConsimtamant?: boolean;
  gruparePeClasa?: boolean;
  folosesteZileImplicite?: boolean;
  disponibilitati?: readonly Disponibilitate[];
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

export type RezultatPotrivire = {
  saptamana: string;
  curse: CursaGrup[];
  nealocati: CopilNealocat[];
};

type SlotPotrivire = {
  data: string;
  zi: ZiSaptamana;
  directie: DirectieCursa;
};

type CopilEligibil = CopilCursa & {
  coordonate: Coordonate;
  adresa: string;
  prenumeParinte: string;
};

type CandidatSofer = {
  parinte: ProfilParinte;
  coordonate: Coordonate;
  locuriMaxime: number;
  locuriScaunCopii: number;
  oraPlecarePreferata?: string;
  oraSosirePreferata?: string;
};

type OprireFamilie = {
  parinteId: string;
  prenumeParinte: string;
  adresa: string;
  coordonate: Coordonate;
  copilIds: string[];
};

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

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

export function estimeazaMinuteCalatorie(
  distantaMetri: number,
  vitezaKmh = VITEZA_MEDIE_URBANA_KMH,
): number {
  if (distantaMetri <= 1) return 0;
  const ore = distantaMetri / 1000 / Math.max(vitezaKmh, 1);
  return Math.max(1, Math.round(ore * 60));
}

export function rezolvaCoordonateParinte(
  parinteId: string,
  coordonateExplicite?: Coordonate,
  fallback: Coordonate = COORDONATE_SCOALA_DEMO,
): Coordonate {
  return coordonateExplicite ?? COORDONATE_PARINTI_DEMO[parinteId] ?? fallback;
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

function oraLaMinute(ora: string): number {
  const [h, m] = ora.split(':').map(Number);
  return h * 60 + m;
}

function minuteLaOra(minuteTotale: number): string {
  const norm =
    ((Math.round(minuteTotale) % MINUTE_PE_ZI) + MINUTE_PE_ZI) % MINUTE_PE_ZI;
  const h = String(Math.floor(norm / 60)).padStart(2, '0');
  const m = String(norm % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function lungimeTraseu<T extends { coordonate: Coordonate }>(
  start: Coordonate,
  opriri: readonly T[],
  end: Coordonate,
): number {
  if (opriri.length === 0) return distantaHaversineMetri(start, end);
  let total = distantaHaversineMetri(start, opriri[0].coordonate);
  for (let i = 0; i < opriri.length - 1; i++) {
    total += distantaHaversineMetri(
      opriri[i].coordonate,
      opriri[i + 1].coordonate,
    );
  }
  total += distantaHaversineMetri(opriri[opriri.length - 1].coordonate, end);
  return total;
}

export function ordoneazaOpririOptim<T extends { coordonate: Coordonate }>(
  start: Coordonate,
  opriri: readonly T[],
  end: Coordonate,
): T[] {
  if (opriri.length <= 1) return [...opriri];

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

/**
 * Genereaza programul carpool pe o saptamana potrivind soferii disponibili
 * cu cei mai apropiati copii eligibili.
 */
export function potrivesteCurseSaptamana({
  profiluri,
  optiuni,
}: {
  profiluri: readonly ProfilParinte[];
  optiuni?: OptiuniPotrivire;
}): RezultatPotrivire {
  const disponibilitatiMap = new Map<string, Disponibilitate>();
  for (const d of optiuni?.disponibilitati ?? []) {
    disponibilitatiMap.set(d.parinteId, d);
  }

  const lunea = optiuni?.luneaSaptamanii ?? luneaSaptamaniiIso();
  const scoala = optiuni?.coordonateScoala ?? COORDONATE_SCOALA_DEMO;
  const maxCopiiPerMasina = optiuni?.maxCopiiPerMasina ?? MAX_COPII_IN_MASINA;
  const curseMaximePerParinte = optiuni?.curseMaximePerParinte ?? CURSE_MAX;
  const ocolMaxMinute = optiuni?.ocolMaxMinute ?? OCOL_MAX_MINUTE;
  const razaMaximaMetri =
    optiuni?.razaMaximaMetri ?? RAZA_MAXIMA_POTRIVIRE_METRI;
  const vitezaMedieKmh = optiuni?.vitezaMedieKmh ?? VITEZA_MEDIE_URBANA_KMH;
  const durataPreluareMin = optiuni?.durataPreluareMin ?? DURATA_PRELUARE_MIN;
  const oraLimitaScoala = optiuni?.oraLimitaScoala ?? ORA_LIMITA_SCOALA;
  const oraPlecareDupaAmiaza =
    optiuni?.oraPlecareDupaAmiaza ?? ORA_PLECARE_DUPA_AMIAZA;
  const necesitaConsimtamant = optiuni?.necesitaConsimtamant ?? true;
  const gruparePeClasa = optiuni?.gruparePeClasa ?? false;
  const folosesteZileImplicite = optiuni?.folosesteZileImplicite ?? true;

  const sloturi: SlotPotrivire[] = ZILE_SAPTAMANA.flatMap((zi, idxZi) => {
    const data = adaugaZileIso(lunea, idxZi);
    return DIRECTII.map((directie) => ({ data, zi, directie }));
  });

  const profiluriEligibile = profiluri.filter(
    (p) => !necesitaConsimtamant || p.consimtamant.acordat,
  );

  const copiiEligibili: CopilEligibil[] = profiluriEligibile.flatMap((p) => {
    const coord = rezolvaCoordonateParinte(p.id, p.coordonate, scoala);
    return extrageCopiiProfil(p).map((c, idx) => ({
      id: idx === 0 ? `copil-${p.id}` : `copil-${p.id}-${idx + 1}`,
      parinteId: p.id,
      prenume: c.prenume,
      initiala: c.prenume.charAt(0).toUpperCase(),
      clasa: c.clasa,
      necesitaScaunAuto: c.inaltimeCm < INALTIME_SCAUN_AUTO_CM,
      coordonate: coord,
      adresa: p.adresaAcasa,
      prenumeParinte: p.prenume,
    }));
  });

  const gasesteDisp = (
    p: ProfilParinte,
    slot: SlotPotrivire,
  ): CursaDisponibila | null => {
    const plan = disponibilitatiMap.get(p.id);
    if (plan) {
      return (
        plan.curse.find(
          (c) =>
            (c.data === slot.data || c.zi === slot.zi) &&
            c.directie === slot.directie,
        ) ?? null
      );
    }
    if (!folosesteZileImplicite || !p.zileDisponibile.includes(slot.zi)) {
      return null;
    }
    return {
      data: slot.data,
      zi: slot.zi,
      directie: slot.directie,
      oraPlecare:
        slot.directie === 'spreScoala' ? '07:35' : oraPlecareDupaAmiaza,
      oraSosire: slot.directie === 'spreScoala' ? oraLimitaScoala : '15:00',
      locuriDisponibile: Math.max(0, p.vehicul.numarLocuri - 1),
    };
  };

  const sloturiPerSofer = new Map<string, number>();
  const incarcareSoferi: Record<string, number> = {};
  for (const p of profiluriEligibile) {
    incarcareSoferi[p.id] = 0;
    sloturiPerSofer.set(
      p.id,
      sloturi.filter((s) => gasesteDisp(p, s) !== null).length,
    );
  }

  const poateTransporta = (
    sofer: CandidatSofer,
    copil: CopilEligibil,
    alocati: readonly CopilEligibil[],
    clasePermise: ReadonlySet<string> | null,
  ): boolean => {
    if (alocati.length >= sofer.locuriMaxime) return false;
    if (copil.necesitaScaunAuto) {
      const scauneOcupate = alocati.filter((c) => c.necesitaScaunAuto).length;
      if (scauneOcupate >= sofer.locuriScaunCopii) return false;
    }
    if (clasePermise && !clasePermise.has(copil.clasa)) return false;
    if (distantaHaversineMetri(sofer.coordonate, copil.coordonate) > razaMaximaMetri) {
      return false;
    }
    if (copil.parinteId !== sofer.parinte.id) {
      const opririUnice = grupeazaOpririFamilii(
        [...alocati, copil],
        sofer.parinte.id,
      );
      const ordonate = ordoneazaOpririOptim(
        sofer.coordonate,
        opririUnice,
        scoala,
      );
      const minDirect = estimeazaMinuteCalatorie(
        distantaHaversineMetri(sofer.coordonate, scoala),
        vitezaMedieKmh,
      );
      const minCuOcol =
        estimeazaMinuteCalatorie(
          lungimeTraseu(sofer.coordonate, ordonate, scoala),
          vitezaMedieKmh,
        ) +
        ordonate.length * durataPreluareMin;
      if (minCuOcol - minDirect > ocolMaxMinute) return false;
    }
    return true;
  };

  const curse: CursaGrup[] = [];
  const nealocati: CopilNealocat[] = [];

  for (const slot of sloturi) {
    const ramasi = [...copiiEligibili];
    const soferiNeutilizati = new Map<string, CandidatSofer>();

    for (const p of profiluriEligibile) {
      const disp = gasesteDisp(p, slot);
      if (!disp) continue;
      const locuriMaxime = Math.min(
        maxCopiiPerMasina,
        Math.max(0, p.vehicul.numarLocuri - 1),
        disp.locuriDisponibile,
      );
      if (locuriMaxime <= 0) continue;
      soferiNeutilizati.set(p.id, {
        parinte: p,
        coordonate: rezolvaCoordonateParinte(p.id, p.coordonate, scoala),
        locuriMaxime,
        locuriScaunCopii: Math.min(p.vehicul.locuriScaunCopii, locuriMaxime),
        oraPlecarePreferata: disp.oraPlecare,
        oraSosirePreferata: disp.oraSosire,
      });
    }

    const scorEchitate = (id: string) =>
      (incarcareSoferi[id] ?? 0) / Math.max(1, sloturiPerSofer.get(id) ?? 1);

    while (ramasi.length > 0 && soferiNeutilizati.size > 0) {
      ramasi.sort((a, b) => {
        if (a.necesitaScaunAuto !== b.necesitaScaunAuto) {
          return a.necesitaScaunAuto ? -1 : 1;
        }
        return a.id.localeCompare(b.id);
      });

      let bestDriver: CandidatSofer | null = null;
      for (const seed of ramasi) {
        const eligibili = Array.from(soferiNeutilizati.values()).filter((s) => {
          const clasePermise = gruparePeClasa
            ? new Set(extrageCopiiProfil(s.parinte).map((c) => c.clasa))
            : null;
          return (
            (incarcareSoferi[s.parinte.id] ?? 0) < curseMaximePerParinte &&
            poateTransporta(s, seed, [], clasePermise)
          );
        });
        if (eligibili.length === 0) continue;

        eligibili.sort((a, b) => {
          const diffLoad =
            scorEchitate(a.parinte.id) - scorEchitate(b.parinte.id);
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
        bestDriver = eligibili[0];
        break;
      }

      if (!bestDriver) break;
      soferiNeutilizati.delete(bestDriver.parinte.id);

      const clasePermise = gruparePeClasa
        ? new Set(extrageCopiiProfil(bestDriver.parinte).map((c) => c.clasa))
        : null;
      const alocati: CopilEligibil[] = [];

      const copiiProprii = ramasi.filter(
        (c) => c.parinteId === bestDriver!.parinte.id,
      );
      for (const cp of copiiProprii) {
        if (poateTransporta(bestDriver, cp, alocati, clasePermise)) {
          alocati.push(cp);
          const idx = ramasi.findIndex((r) => r.id === cp.id);
          if (idx !== -1) ramasi.splice(idx, 1);
        }
      }

      while (alocati.length < bestDriver.locuriMaxime && ramasi.length > 0) {
        const candidati = ramasi
          .filter((c) =>
            poateTransporta(bestDriver!, c, alocati, clasePermise),
          )
          .sort((a, b) => {
            const distA = distantaHaversineMetri(
              bestDriver!.coordonate,
              a.coordonate,
            );
            const distB = distantaHaversineMetri(
              bestDriver!.coordonate,
              b.coordonate,
            );
            if (Math.abs(distA - distB) > 5) return distA - distB;
            if (a.necesitaScaunAuto !== b.necesitaScaunAuto) {
              return a.necesitaScaunAuto ? -1 : 1;
            }
            return a.id.localeCompare(b.id);
          });
        if (candidati.length === 0) break;
        const ales = candidati[0];
        alocati.push(ales);
        const idx = ramasi.findIndex((r) => r.id === ales.id);
        if (idx !== -1) ramasi.splice(idx, 1);
      }

      if (alocati.length === 0) continue;

      const esteDimineata = slot.directie === 'spreScoala';
      const startCoord = esteDimineata ? bestDriver.coordonate : scoala;
      const endCoord = esteDimineata ? scoala : bestDriver.coordonate;
      const opririFamilii = grupeazaOpririFamilii(
        alocati,
        bestDriver.parinte.id,
      );
      const ordonate = ordoneazaOpririOptim(startCoord, opririFamilii, endCoord);
      const distantaTotalaMetri = Math.round(
        lungimeTraseu(startCoord, ordonate, endCoord),
      );
      const minuteDirect = estimeazaMinuteCalatorie(
        distantaHaversineMetri(bestDriver.coordonate, scoala),
        vitezaMedieKmh,
      );

      const segmenteMin: number[] = [];
      let prev = startCoord;
      for (const op of ordonate) {
        segmenteMin.push(
          estimeazaMinuteCalatorie(
            distantaHaversineMetri(prev, op.coordonate),
            vitezaMedieKmh,
          ),
        );
        prev = op.coordonate;
      }
      segmenteMin.push(
        estimeazaMinuteCalatorie(
          distantaHaversineMetri(prev, endCoord),
          vitezaMedieKmh,
        ),
      );

      const durataTotalaMin = Math.max(
        1,
        segmenteMin.reduce((a, b) => a + b, 0) +
          ordonate.length * durataPreluareMin,
      );
      const ocolMinute = Math.max(0, durataTotalaMin - minuteDirect);

      const oraSosireMin = esteDimineata
        ? oraLaMinute(bestDriver.oraSosirePreferata ?? oraLimitaScoala)
        : oraLaMinute(bestDriver.oraPlecarePreferata ?? oraPlecareDupaAmiaza) +
          durataTotalaMin;
      const oraPlecareMin = esteDimineata
        ? oraSosireMin - durataTotalaMin
        : oraLaMinute(bestDriver.oraPlecarePreferata ?? oraPlecareDupaAmiaza);

      let cursor = oraPlecareMin;
      const opririFinale: OprireCursa[] = ordonate.map((op, idx) => {
        cursor += segmenteMin[idx];
        const oraEstimata = minuteLaOra(cursor);
        cursor += durataPreluareMin;
        return {
          parinteId: op.parinteId,
          prenumeParinte: op.prenumeParinte,
          adresa: op.adresa,
          lat: op.coordonate.lat,
          lng: op.coordonate.lng,
          oraEstimata,
          distantaMetri: Math.round(
            distantaHaversineMetri(bestDriver!.coordonate, op.coordonate),
          ),
          copilIds: op.copilIds,
        };
      });

      const slotSlug = esteDimineata ? 'morning' : 'afternoon';
      curse.push({
        id: `${slot.data}-${slotSlug}-${bestDriver.parinte.id}`,
        grupId: `${slot.data}-${slotSlug}-${bestDriver.parinte.id}`,
        data: slot.data,
        zi: slot.zi,
        directie: slot.directie,
        oraPlecare: minuteLaOra(oraPlecareMin),
        oraSosire: minuteLaOra(oraSosireMin),
        soferId: bestDriver.parinte.id,
        soferNume: bestDriver.parinte.numeComplet,
        soferPrenume: bestDriver.parinte.prenume,
        soferTelefon: bestDriver.parinte.telefon,
        soferMasina: `${bestDriver.parinte.vehicul.marca} ${bestDriver.parinte.vehicul.model} (${bestDriver.parinte.vehicul.culoare})`,
        locuriTotale: bestDriver.locuriMaxime,
        locuriOcupate: alocati.length,
        copii: alocati.map((c) => ({
          id: c.id,
          parinteId: c.parinteId,
          prenume: c.prenume,
          initiala: c.initiala,
          clasa: c.clasa,
          necesitaScaunAuto: c.necesitaScaunAuto,
        })),
        opriri: opririFinale,
        distantaTotalaMetri,
        ocolMinute,
        necesitaInlocuitor: false,
      });

      incarcareSoferi[bestDriver.parinte.id] =
        (incarcareSoferi[bestDriver.parinte.id] ?? 0) + 1;
    }

    for (const c of ramasi) {
      nealocati.push({
        copilId: c.id,
        parinteId: c.parinteId,
        prenume: c.prenume,
        data: slot.data,
        zi: slot.zi,
        directie: slot.directie,
        motiv: c.necesitaScaunAuto
          ? 'Niciun șofer disponibil cu scaun auto și locuri în raza maximă'
          : 'Niciun șofer disponibil cu locuri în raza maximă',
      });
    }
  }

  return { saptamana: lunea, curse, nealocati };
}
