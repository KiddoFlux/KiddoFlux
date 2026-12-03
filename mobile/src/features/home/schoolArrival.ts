import { SCOLI_SIBIU } from '@/data/demoProfiluri';
import type { CopilCursa, CursaGrup } from '@/types/cursa';
import type { Coordonate, ProfilParinte, Scoala } from '@/types/profil';

export const RAZA_SOSIRE_METRI = 50;
export const DURATA_OPRIRII_MS = 10_000;

const PRECIZIE_MAXIMA_METRI = 25;
const VITEZA_MAXIMA_OPRIRE_MPS = 1.2;
const DEPLASARE_MAXIMA_OPRIRE_METRI = 15;
const INTERVAL_MAXIM_INTRE_ESANTIOANE_MS = 3_000;
const RAZA_PAMANTULUI_METRI = 6_371_000;

type Pozitie = {
  lat: number;
  lng: number;
};

export type ProgresProximitate = {
  inceputLa: number | null;
  ultimaCitireLa: number | null;
  pozitieAncora: Pozitie | null;
  durataMs: number;
};

export type CitireLocatie = Pozitie & {
  acuratete: number | null;
  viteza: number | null;
};

export type EvaluareProximitate = {
  progres: ProgresProximitate;
  stare:
    'in afara' | 'precizie slaba' | 'in miscare' | 'numaratoare' | 'validata';
};

export const PROGRES_PROXIMITATE_INITIAL: ProgresProximitate = {
  inceputLa: null,
  ultimaCitireLa: null,
  pozitieAncora: null,
  durataMs: 0,
};

function normalizeaza(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function gasesteCoordonateScoala(scoala: Scoala): Coordonate | null {
  const nume = normalizeaza(scoala.denumire);
  const adresa = normalizeaza(scoala.adresa);
  const potrivire =
    SCOLI_SIBIU.find((item) => normalizeaza(item.denumire) === nume) ??
    SCOLI_SIBIU.find((item) => normalizeaza(item.adresa) === adresa);

  return potrivire?.coordonate ?? null;
}

function parseazaData(dataIso?: string): Date | null {
  if (!dataIso || !/^\d{4}-\d{2}-\d{2}$/.test(dataIso)) return null;
  const [an, luna, zi] = dataIso.split('-').map(Number);
  const data = new Date(an, luna - 1, zi);
  if (
    data.getFullYear() !== an ||
    data.getMonth() !== luna - 1 ||
    data.getDate() !== zi
  ) {
    return null;
  }
  return data;
}

export function calculeazaVarstaLaData(
  dataNasterii?: string,
  dataCursei?: string,
): number | null {
  const nastere = parseazaData(dataNasterii);
  const cursa = parseazaData(dataCursei);
  if (!nastere || !cursa || nastere > cursa) return null;

  let varsta = cursa.getFullYear() - nastere.getFullYear();
  if (
    cursa.getMonth() < nastere.getMonth() ||
    (cursa.getMonth() === nastere.getMonth() &&
      cursa.getDate() < nastere.getDate())
  ) {
    varsta -= 1;
  }
  return varsta;
}

export function necesitaQrPentruCopil(
  dataNasterii: string | undefined,
  dataCursei: string,
): boolean {
  const varsta = calculeazaVarstaLaData(dataNasterii, dataCursei);
  return varsta === null || varsta < 12;
}

function copilulDinCursa(
  profil: ProfilParinte,
  copilCursa: CopilCursa,
): ProfilParinte['copil'] | undefined {
  const copii =
    profil.copii && profil.copii.length > 0
      ? profil.copii
      : profil.copil
        ? [profil.copil]
        : [];
  const prefix = `copil-${profil.id}`;
  const sufix = copilCursa.id.slice(prefix.length);

  if (copilCursa.id === prefix) return copii[0];
  const indexCopil = /^-(\d+)$/.exec(sufix);
  if (copilCursa.id.startsWith(prefix) && indexCopil) {
    return copii[Number(indexCopil[1]) - 1];
  }

  return copii.find(
    (copil) => normalizeaza(copil.prenume) === normalizeaza(copilCursa.prenume),
  );
}

export function copiiCursaCareNecesitaQr(
  cursa: CursaGrup,
  profiluri: readonly ProfilParinte[],
): CopilCursa[] {
  return cursa.copii.filter((copilCursa) => {
    const profil = profiluri.find((item) => item.id === copilCursa.parinteId);
    const copil = profil && copilulDinCursa(profil, copilCursa);
    return !copil || necesitaQrPentruCopil(copil.dataNasterii, cursa.data);
  });
}

function distantaMetri(a: Pozitie, b: Pozitie): number {
  const inRadiani = (grade: number) => (grade * Math.PI) / 180;
  const diferentaLat = inRadiani(b.lat - a.lat);
  const diferentaLng = inRadiani(b.lng - a.lng);
  const latA = inRadiani(a.lat);
  const latB = inRadiani(b.lat);
  const h =
    Math.sin(diferentaLat / 2) ** 2 +
    Math.cos(latA) * Math.cos(latB) * Math.sin(diferentaLng / 2) ** 2;
  return 2 * RAZA_PAMANTULUI_METRI * Math.asin(Math.sqrt(h));
}

function reset(stare: EvaluareProximitate['stare']): EvaluareProximitate {
  return { progres: PROGRES_PROXIMITATE_INITIAL, stare };
}

export function evalueazaCitireLocatie(
  anterior: ProgresProximitate,
  locatie: CitireLocatie,
  scoala: Coordonate,
  acumMs: number,
): EvaluareProximitate {
  if (
    locatie.acuratete === null ||
    !Number.isFinite(locatie.acuratete) ||
    locatie.acuratete > PRECIZIE_MAXIMA_METRI
  ) {
    return reset('precizie slaba');
  }

  if (distantaMetri(locatie, scoala) > RAZA_SOSIRE_METRI) {
    return reset('in afara');
  }

  if (locatie.viteza !== null && locatie.viteza > VITEZA_MAXIMA_OPRIRE_MPS) {
    return reset('in miscare');
  }

  const intervalMs =
    anterior.ultimaCitireLa === null ? 0 : acumMs - anterior.ultimaCitireLa;
  const derivaMetri =
    anterior.pozitieAncora === null
      ? 0
      : distantaMetri(anterior.pozitieAncora, locatie);
  const resetat =
    anterior.inceputLa === null ||
    intervalMs < 0 ||
    intervalMs > INTERVAL_MAXIM_INTRE_ESANTIOANE_MS ||
    derivaMetri > DEPLASARE_MAXIMA_OPRIRE_METRI;

  const inceputLa =
    anterior.inceputLa === null || resetat ? acumMs : anterior.inceputLa;
  const pozitieAncora = resetat ? locatie : anterior.pozitieAncora;
  const durataMs = acumMs - inceputLa;
  const progres: ProgresProximitate = {
    inceputLa,
    ultimaCitireLa: acumMs,
    pozitieAncora,
    durataMs,
  };

  return {
    progres,
    stare: durataMs >= DURATA_OPRIRII_MS ? 'validata' : 'numaratoare',
  };
}
