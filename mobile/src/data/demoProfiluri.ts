import type { Coordonate, ProfilParinte, Scoala, ZiSaptamana } from '@/types/profil';
import { determinaTipScaun } from '@/utils/scaunAuto';

export const SCOALA_DEMO: Scoala = {
  denumire: 'Scoala Gimnaziala Ion Luca Caragiale Sibiu',
  adresa: 'Strada Vasile Alecsandri 10, 550372 Sibiu',
};

export const COORDONATE_SCOALA_DEMO: Coordonate = {
  lat: 45.7926,
  lng: 24.1518,
};

export const COORDONATE_PARINTI_DEMO: Readonly<Record<string, Coordonate>> = {
  // Zona Vest (Parc Sub Arini)
  'parinte-01': { lat: 45.7868, lng: 24.1445 },
  'parinte-02': { lat: 45.7874, lng: 24.1456 },
  'parinte-04': { lat: 45.7862, lng: 24.1462 },
  'parinte-11': { lat: 45.7879, lng: 24.1439 },
  'parinte-12': { lat: 45.7859, lng: 24.1449 },
  // Zona Sud-Est (Hipodrom)
  'parinte-03': { lat: 45.7845, lng: 24.1592 },
  'parinte-05': { lat: 45.7852, lng: 24.1581 },
  'parinte-06': { lat: 45.7849, lng: 24.1605 },
  'parinte-08': { lat: 45.7839, lng: 24.1586 },
  'parinte-15': { lat: 45.7856, lng: 24.1598 },
  // Zona Nord (Terezian)
  'parinte-07': { lat: 45.8012, lng: 24.1492 },
  'parinte-09': { lat: 45.8005, lng: 24.151 },
  'parinte-10': { lat: 45.8009, lng: 24.1522 },
  'parinte-13': { lat: 45.8018, lng: 24.1503 },
  'parinte-14': { lat: 45.7998, lng: 24.1485 },
};

const TOATE_ZILELE: ZiSaptamana[] = ['luni', 'marți', 'miercuri', 'joi', 'vineri'];
const fara = (...zile: ZiSaptamana[]) =>
  TOATE_ZILELE.filter((z) => !zile.includes(z));

function demoProfil(params: {
  nr: number;
  prenume: string;
  nume: string;
  email: string;
  adresaAcasa: string;
  vehicul: ProfilParinte['vehicul'];
  copil: Omit<ProfilParinte['copil'], 'necesitaScaunAuto' | 'tipScaun'>;
  zileDisponibile?: ZiSaptamana[];
  consimtamant: string | null;
}): ProfilParinte {
  const id = `parinte-${String(params.nr).padStart(2, '0')}`;
  return {
    id,
    prenume: params.prenume,
    nume: params.nume,
    numeComplet: `${params.prenume} ${params.nume}`,
    telefon: `0700 100 ${String(params.nr).padStart(3, '0')}`,
    email: params.email,
    adresaAcasa: params.adresaAcasa,
    coordonate: COORDONATE_PARINTI_DEMO[id],
    scoala: { ...SCOALA_DEMO },
    vehicul: params.vehicul,
    copil: {
      ...params.copil,
      necesitaScaunAuto: params.copil.inaltimeCm < 135,
      tipScaun: determinaTipScaun(params.copil.inaltimeCm).tip,
    },
    zileDisponibile: params.zileDisponibile ?? TOATE_ZILELE,
    consimtamant: {
      acordat: params.consimtamant !== null,
      data: params.consimtamant,
    },
    ultimaDeclarareInaltime: null,
  };
}

export const DEMO_PROFILURI: readonly ProfilParinte[] = [
  demoProfil({
    nr: 1,
    prenume: 'Ana',
    nume: 'Popescu',
    email: 'ana.popescu@email.com',
    adresaAcasa: 'Str. Lalelelor 12',
    vehicul: { marca: 'Dacia', model: 'Duster', anFabricatie: 2021, culoare: 'Gri', numarLocuri: 5, numarInmatriculare: 'SB 21 KFA', locuriScaunCopii: 2 },
    copil: { prenume: 'Luca', inaltimeCm: 128, numarMatricol: '2024/0187', clasa: 'a III-a' },
    consimtamant: '2026-09-14',
  }),
  demoProfil({
    nr: 2,
    prenume: 'Ioana',
    nume: 'Pavel',
    email: 'ioana.pavel@email.com',
    adresaAcasa: 'Str. Trandafirilor 5',
    vehicul: { marca: 'Skoda', model: 'Octavia', anFabricatie: 2019, culoare: 'Alb', numarLocuri: 5, numarInmatriculare: 'SB 47 MTR', locuriScaunCopii: 1 },
    copil: { prenume: 'Maria', inaltimeCm: 137, numarMatricol: '2024/0112', clasa: 'a III-a' },
    zileDisponibile: fara('vineri'),
    consimtamant: '2026-09-15',
  }),
  demoProfil({
    nr: 3,
    prenume: 'Mihai',
    nume: 'Dumitru',
    email: 'mihai.dumitru@email.com',
    adresaAcasa: 'Str. Crizantemelor 8',
    vehicul: { marca: 'Volkswagen', model: 'Touran', anFabricatie: 2020, culoare: 'Negru', numarLocuri: 7, numarInmatriculare: 'SB 05 DMH', locuriScaunCopii: 3 },
    copil: { prenume: 'Andrei', inaltimeCm: 142, numarMatricol: '2023/0231', clasa: 'a IV-a' },
    consimtamant: '2026-09-14',
  }),
  demoProfil({
    nr: 4,
    prenume: 'Elena',
    nume: 'Radu',
    email: 'elena.radu@email.com',
    adresaAcasa: 'Str. Teilor 21',
    vehicul: { marca: 'Renault', model: 'Clio', anFabricatie: 2018, culoare: 'Roșu', numarLocuri: 5, numarInmatriculare: 'SB 63 ERD', locuriScaunCopii: 1 },
    copil: { prenume: 'Sofia', inaltimeCm: 124, numarMatricol: '2024/0098', clasa: 'a II-a' },
    zileDisponibile: fara('miercuri'),
    consimtamant: '2026-09-16',
  }),
  demoProfil({
    nr: 5,
    prenume: 'Dan',
    nume: 'Constantin',
    email: 'dan.constantin@email.com',
    adresaAcasa: 'Str. Plopilor 3',
    vehicul: { marca: 'Ford', model: 'Focus', anFabricatie: 2017, culoare: 'Albastru', numarLocuri: 5, numarInmatriculare: 'SB 18 DNC', locuriScaunCopii: 0 },
    copil: { prenume: 'David', inaltimeCm: 138, numarMatricol: '2023/0305', clasa: 'a IV-a' },
    consimtamant: '2026-09-17',
  }),
  demoProfil({
    nr: 6,
    prenume: 'Cristina',
    nume: 'Munteanu',
    email: 'cristina.munteanu@email.com',
    adresaAcasa: 'Str. Salcâmilor 17',
    vehicul: { marca: 'Toyota', model: 'RAV4', anFabricatie: 2022, culoare: 'Argintiu', numarLocuri: 5, numarInmatriculare: 'SB 72 CRM', locuriScaunCopii: 2 },
    copil: { prenume: 'Teodora', inaltimeCm: 139, numarMatricol: '2023/0144', clasa: 'a IV-a' },
    consimtamant: '2026-09-14',
  }),
  demoProfil({
    nr: 7,
    prenume: 'Bogdan',
    nume: 'Stan',
    email: 'bogdan.stan@email.com',
    adresaAcasa: 'Str. Bujorilor 9',
    vehicul: { marca: 'Hyundai', model: 'Tucson', anFabricatie: 2021, culoare: 'Verde', numarLocuri: 5, numarInmatriculare: 'SB 34 BGS', locuriScaunCopii: 2 },
    copil: { prenume: 'Matei', inaltimeCm: 144, numarMatricol: '2023/0176', clasa: 'a IV-a' },
    zileDisponibile: fara('luni'),
    consimtamant: '2026-09-18',
  }),
  demoProfil({
    nr: 8,
    prenume: 'Alina',
    nume: 'Ionescu',
    email: 'alina.ionescu@email.com',
    adresaAcasa: 'Str. Macilor 14',
    vehicul: { marca: 'Opel', model: 'Zafira', anFabricatie: 2016, culoare: 'Gri', numarLocuri: 7, numarInmatriculare: 'SB 09 ALI', locuriScaunCopii: 3 },
    copil: { prenume: 'Daria', inaltimeCm: 121, numarMatricol: '2025/0063', clasa: 'a I-a' },
    consimtamant: '2026-09-15',
  }),
  demoProfil({
    nr: 9,
    prenume: 'Vlad',
    nume: 'Georgescu',
    email: 'vlad.georgescu@email.com',
    adresaAcasa: 'Str. Narciselor 2',
    vehicul: { marca: 'Skoda', model: 'Kodiaq', anFabricatie: 2023, culoare: 'Negru', numarLocuri: 7, numarInmatriculare: 'SB 81 VLG', locuriScaunCopii: 3 },
    copil: { prenume: 'Rareș', inaltimeCm: 145, numarMatricol: '2022/0289', clasa: 'a IV-a' },
    consimtamant: '2026-09-16',
  }),
  demoProfil({
    nr: 10,
    prenume: 'Raluca',
    nume: 'Dinu',
    email: 'raluca.dinu@email.com',
    adresaAcasa: 'Str. Florilor 30',
    vehicul: { marca: 'Kia', model: 'Ceed', anFabricatie: 2020, culoare: 'Alb', numarLocuri: 5, numarInmatriculare: 'SB 26 RLD', locuriScaunCopii: 1 },
    copil: { prenume: 'Ilinca', inaltimeCm: 136, numarMatricol: '2024/0157', clasa: 'a III-a' },
    zileDisponibile: fara('joi'),
    consimtamant: null,
  }),
  demoProfil({
    nr: 11,
    prenume: 'Sorin',
    nume: 'Marinescu',
    email: 'sorin.marinescu@email.com',
    adresaAcasa: 'Str. Castanilor 6',
    vehicul: { marca: 'Dacia', model: 'Logan', anFabricatie: 2019, culoare: 'Albastru', numarLocuri: 5, numarInmatriculare: 'SB 55 SRM', locuriScaunCopii: 0 },
    copil: { prenume: 'Tudor', inaltimeCm: 135, numarMatricol: '2024/0202', clasa: 'a III-a' },
    consimtamant: '2026-09-17',
  }),
  demoProfil({
    nr: 12,
    prenume: 'Monica',
    nume: 'Barbu',
    email: 'monica.barbu@email.com',
    adresaAcasa: 'Aleea Parcului 4',
    vehicul: { marca: 'Peugeot', model: '3008', anFabricatie: 2021, culoare: 'Bordo', numarLocuri: 5, numarInmatriculare: 'SB 40 MNB', locuriScaunCopii: 2 },
    copil: { prenume: 'Irina', inaltimeCm: 133, numarMatricol: '2024/0219', clasa: 'a III-a' },
    zileDisponibile: fara('marți', 'vineri'),
    consimtamant: '2026-09-18',
  }),
  demoProfil({
    nr: 13,
    prenume: 'Florin',
    nume: 'Toma',
    email: 'florin.toma@email.com',
    adresaAcasa: 'Str. Brazilor 11',
    vehicul: { marca: 'Ford', model: 'Galaxy', anFabricatie: 2015, culoare: 'Argintiu', numarLocuri: 7, numarInmatriculare: 'SB 12 FLT', locuriScaunCopii: 3 },
    copil: { prenume: 'Ștefan', inaltimeCm: 143, numarMatricol: '2022/0318', clasa: 'a IV-a' },
    consimtamant: '2026-09-14',
  }),
  demoProfil({
    nr: 14,
    prenume: 'Adriana',
    nume: 'Lupu',
    email: 'adriana.lupu@email.com',
    adresaAcasa: 'Str. Cireșilor 19',
    vehicul: { marca: 'Volkswagen', model: 'Golf', anFabricatie: 2019, culoare: 'Roșu', numarLocuri: 5, numarInmatriculare: 'SB 68 ADL', locuriScaunCopii: 1 },
    copil: { prenume: 'Sara', inaltimeCm: 117, numarMatricol: '2025/0031', clasa: 'pregătitoare' },
    consimtamant: null,
  }),
  demoProfil({
    nr: 15,
    prenume: 'Gabriel',
    nume: 'Neagu',
    email: 'gabriel.neagu@email.com',
    adresaAcasa: 'Str. Merilor 7',
    vehicul: { marca: 'Honda', model: 'CR-V', anFabricatie: 2020, culoare: 'Gri', numarLocuri: 5, numarInmatriculare: 'SB 93 GBN', locuriScaunCopii: 2 },
    copil: { prenume: 'Victor', inaltimeCm: 141, numarMatricol: '2023/0267', clasa: 'a III-a' },
    zileDisponibile: fara('luni', 'joi'),
    consimtamant: '2026-09-15',
  }),
];

/** Inlocuieste profilul utilizatorului logat in lista demo (pastrand coordonatele implicite). */
export function combinaProfilCuDemo(profil?: ProfilParinte | null): ProfilParinte[] {
  if (!profil) return [...DEMO_PROFILURI];
  const profilCuCoord: ProfilParinte = {
    ...profil,
    coordonate: profil.coordonate ?? COORDONATE_PARINTI_DEMO[profil.id],
  };
  const exista = DEMO_PROFILURI.some((p) => p.id === profil.id);
  if (!exista) return [...DEMO_PROFILURI, profilCuCoord];
  return DEMO_PROFILURI.map((p) => (p.id === profil.id ? profilCuCoord : p));
}
