import type { Coordonate, ProfilParinte, Scoala, ZiSaptamana } from '@/types/profil';
import { determinaTipScaun } from '@/utils/scaunAuto';

export const SCOALA_DEMO: Scoala = {
  denumire: 'Scoala Gimnaziala Ion Luca Caragiale Sibiu',
  adresa: 'Strada Vasile Alecsandri 10, 550372 Sibiu',
};

export const COORDONATE_SCOALA_DEMO: Coordonate = {
  lat: 45.7768675,
  lng: 24.1416047,
};

export type ScoalaCuLocatie = Scoala & { coordonate: Coordonate };

/** Adrese și coordonate din profilurile publice de pe https://edulist.ro/scoli/sibiu. */
export const SCOLI_SIBIU: readonly ScoalaCuLocatie[] = [
  {
    ...SCOALA_DEMO,
    coordonate: COORDONATE_SCOALA_DEMO,
  },
  { denumire: 'Școala Militară de Maiștri Militari și Subofițeri Pt Comunicații Tehn Infor. și Apărare Cibernetică', adresa: 'Strada Milea Vasile, general nr. 3-5, 550331 Sibiu', coordonate: { lat: 45.7879409, lng: 24.1519222 } },
  { denumire: 'Colegiul Național "Gheorghe Lazăr" Sibiu', adresa: 'Lazăr Gheorghe 1, 550165 Sibiu', coordonate: { lat: 45.7965662, lng: 24.1535949 } },
  { denumire: 'Colegiul Național "Octavian Goga" Sibiu', adresa: 'Mitropoliei 34, 550179 Sibiu', coordonate: { lat: 45.7933827, lng: 24.1454332 } },
  { denumire: 'Colegiul Național Pedagogic "Andrei Șaguna" Sibiu', adresa: 'Turnu Roșu 2, 550361 Sibiu', coordonate: { lat: 45.7820867, lng: 24.1539821 } },
  { denumire: 'Colegiul Național "Samuel Von Brukenthal" Sibiu', adresa: 'Piața Huet 5, 550182 Sibiu', coordonate: { lat: 45.7972547, lng: 24.1497033 } },
  { denumire: 'Colegiul "Pestalozzi" Sibiu', adresa: 'Calea Dumbrăvii 123, 550324 Sibiu', coordonate: { lat: 45.7750896, lng: 24.1427581 } },
  { denumire: 'Centrul Școlar de Educație Incluzivă "Elena Delia Stoicescu" Sibiu', adresa: 'Dr. Dumitru Bagdazar 12, 550082 Sibiu', coordonate: { lat: 45.8079703, lng: 24.1549273 } },
  { denumire: 'Centrul Școlar de Educație Incluzivă Nr. 2 Sibiu', adresa: 'Șaguna Andrei 8, 550009 Sibiu', coordonate: { lat: 45.7926401, lng: 24.1463162 } },
  { denumire: 'Charlotte Dietrich Private School', adresa: 'Raului 30, Sibiu', coordonate: { lat: 45.801683, lng: 24.1443425 } },
  { denumire: 'Școala Gimnazială Nr. 1 Sibiu', adresa: 'Strada HATEGULUI/ SĂLAJULUI nr. 8/8, 550069 Sibiu', coordonate: { lat: 45.7857958, lng: 24.1344204 } },
  { denumire: 'Colegiul Agricol "Daniil Popovici Barcianu" Sibiu', adresa: 'BANATULUI 2, 550011 Sibiu', coordonate: { lat: 45.7916279, lng: 24.1458646 } },
  { denumire: 'Colegiul Economic "George Barițiu" Sibiu', adresa: 'Oituz 31, 550337 Sibiu', coordonate: { lat: 45.7837552, lng: 24.1506838 } },
  { denumire: 'Colegiul Tehnic "Cibinium" Sibiu', adresa: 'Dealului 4, 550010 Sibiu', coordonate: { lat: 45.793101, lng: 24.1437491 } },
  { denumire: 'Colegiul Tehnic Energetic Sibiu', adresa: 'ELECTRICIENILOR 1, 550311 Sibiu', coordonate: { lat: 45.7841475, lng: 24.1685427 } },
  { denumire: 'Liceul de Artă Sibiu', adresa: 'Odobescu Alexandru 2, 550195 Sibiu', coordonate: { lat: 45.7971672, lng: 24.1493671 } },
  { denumire: 'Liceul Româno - Finlandez Eri Sibiu', adresa: 'Dealului 6, 550010 Sibiu', coordonate: { lat: 45.7926932, lng: 24.1432042 } },
  { denumire: 'Liceul Tehnologic "Avram Iancu" Sibiu', adresa: 'Movilei 8, 550184 Sibiu', coordonate: { lat: 45.7988238, lng: 24.1537343 } },
  { denumire: 'Liceul Tehnologic Construcții și Arhitectură "Carol I" Sibiu', adresa: 'Pedagogilor 7, 550132 Sibiu', coordonate: { lat: 45.7981867, lng: 24.1387164 } },
  { denumire: 'Liceul Tehnologic de Industrie Alimentară "Terezianum" Sibiu', adresa: 'POSTAVARILOR 18, 550081 Sibiu', coordonate: { lat: 45.8068385, lng: 24.149992 } },
  { denumire: 'Liceul Tehnologic "Henri Coandă" Sibiu', adresa: 'HENRI COANDA 51, 550234 Sibiu', coordonate: { lat: 45.7969682, lng: 24.1785971 } },
  { denumire: 'Liceul Tehnologic "Independența" Sibiu', adresa: 'GLADIOLELOR 2, 550109 Sibiu', coordonate: { lat: 45.8053988, lng: 24.1494739 } },
  { denumire: 'Liceul Teologic Baptist "Betania" Sibiu', adresa: 'NICOLAE IORGA 56B, 550407 Sibiu', coordonate: { lat: 45.7794016, lng: 24.1504214 } },
  { denumire: 'Liceul Teoretic "Constantin Noica" Sibiu', adresa: 'Ostirii 5, 550388 Sibiu', coordonate: { lat: 45.7774964, lng: 24.1547925 } },
  { denumire: 'Liceul Teoretic "Onisifor Ghibu" Sibiu', adresa: 'Bihorului 3, 550064 Sibiu', coordonate: { lat: 45.7900085, lng: 24.1353856 } },
  { denumire: 'Școala Gimnazială "Andreiană" Sibiu', adresa: 'Mălinului 4, 550271 Sibiu', coordonate: { lat: 45.8113812, lng: 24.1844537 } },
  { denumire: 'Școala Gimnazială "Ioan Slavici" Sibiu', adresa: 'Macaralei 1, 550223 Sibiu', coordonate: { lat: 45.8006711, lng: 24.1703833 } },
  { denumire: 'Școala Gimnazială "Nicolae Iorga" Sibiu', adresa: 'Nicolae Iorga 56, 550407 Sibiu', coordonate: { lat: 45.7785448, lng: 24.1521223 } },
  { denumire: 'Școala Gimnazială Nr. 10 Sibiu', adresa: 'E.A.BIELZ 60, 550031 Sibiu', coordonate: { lat: 45.7896925, lng: 24.1182112 } },
  { denumire: 'Școala Gimnazială Nr. 11 Sibiu', adresa: 'Gorunului 2, 550272 Sibiu', coordonate: { lat: 45.8116314, lng: 24.1834349 } },
  { denumire: 'Școala Gimnazială Nr. 12 Sibiu', adresa: 'Cluj 1-3, 550130 Sibiu', coordonate: { lat: 45.8034789, lng: 24.1449997 } },
  { denumire: 'Școala Gimnazială Nr. 13 Sibiu', adresa: 'LUNGĂ 74, 550107 Sibiu', coordonate: { lat: 45.8066027, lng: 24.1458973 } },
  { denumire: 'Școala Gimnazială Nr. 18 Sibiu', adresa: 'LUNGA 65, 550107 Sibiu', coordonate: { lat: 45.8096263, lng: 24.1472116 } },
  { denumire: 'Școala Gimnazială Nr. 21 Sibiu', adresa: 'LUPTEI 27, 550362 Sibiu', coordonate: { lat: 45.7806362, lng: 24.1600442 } },
  { denumire: 'Școala Gimnazială Nr. 23 Sibiu', adresa: 'OSLO 2A, 550099 Sibiu', coordonate: { lat: 45.813844, lng: 24.135051 } },
  { denumire: 'Școala Gimnazială Nr. 25 Sibiu', adresa: 'Sibiel 6, 550150 Sibiu', coordonate: { lat: 45.768927, lng: 24.1271823 } },
  { denumire: 'Școala Gimnazială Nr. 2 Sibiu', adresa: 'AVRAM IANCU 13, 550183 Sibiu', coordonate: { lat: 45.7984854, lng: 24.153532 } },
  { denumire: 'Școala Gimnazială Nr. 4 Sibiu', adresa: 'Spartacus 4-6, 550282 Sibiu', coordonate: { lat: 45.7906911, lng: 24.1617708 } },
  { denumire: 'Școala Gimnazială Nr. 8 Sibiu', adresa: 'LUPENI 50, 550205 Sibiu', coordonate: { lat: 45.8038217, lng: 24.165219 } },
  { denumire: 'Școala Gimnazială Preventorială Nr.22 Sibiu', adresa: 'DR.BAGDAZAR 12, 550082 Sibiu', coordonate: { lat: 45.8079703, lng: 24.1549273 } },
  { denumire: 'Școala Gimnazială "Radu Selejan" Sibiu', adresa: 'SOIMULUI 13, 550311 Sibiu', coordonate: { lat: 45.783147, lng: 24.1665568 } },
  { denumire: 'Școala Gimnazială "Regele Ferdinand" Sibiu', adresa: 'SUREANU 1A, 550297 Sibiu', coordonate: { lat: 45.7865688, lng: 24.173149 } },
  { denumire: 'Școala Gimnazială "Regina Maria" Sibiu', adresa: 'Zaharia Boiu 1, 550006 Sibiu', coordonate: { lat: 45.7892878, lng: 24.1466554 } },
  { denumire: 'Școala Internațională Sibiu', adresa: 'Constituției 2, 550253 Sibiu', coordonate: { lat: 45.7997573, lng: 24.1568658 } },
  { denumire: 'Școala Postliceală Feg Sibiu', adresa: 'Lirei 4, 550284 Sibiu', coordonate: { lat: 45.7909994, lng: 24.1700026 } },
  { denumire: 'Școala Postliceală "Henri Coandă" Sibiu', adresa: 'Dealului 4, 550010 Sibiu', coordonate: { lat: 45.793101, lng: 24.1437491 } },
  { denumire: 'Școala Postliceală Sanitară "Virginia Henderson" Sibiu', adresa: 'Someșului 57, 550003 Sibiu', coordonate: { lat: 45.7869732, lng: 24.1479541 } },
  { denumire: 'Școala Primară Anima Sibiu', adresa: 'Constituției 2, 550253 Sibiu', coordonate: { lat: 45.7997573, lng: 24.1568658 } },
  { denumire: 'Școala Primară "Edu 4 Joy" Sibiu', adresa: 'Dr. Ion Rațiu 2, 550012 Sibiu', coordonate: { lat: 45.7905501, lng: 24.1442858 } },
  { denumire: 'Școala Primară "Fram" Sibiu', adresa: 'Berăriei 4, 550173 Sibiu', coordonate: { lat: 45.7908151, lng: 24.151719 } },
];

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
    copil: { prenume: 'Luca', dataNasterii: '2017-02-14', inaltimeCm: 128, numarMatricol: '2024/0187', clasa: 'a III-a' },
    consimtamant: '2026-09-14',
  }),
  demoProfil({
    nr: 2,
    prenume: 'Ioana',
    nume: 'Pavel',
    email: 'ioana.pavel@email.com',
    adresaAcasa: 'Str. Trandafirilor 5',
    vehicul: { marca: 'Skoda', model: 'Octavia', anFabricatie: 2019, culoare: 'Alb', numarLocuri: 5, numarInmatriculare: 'SB 47 MTR', locuriScaunCopii: 1 },
    copil: { prenume: 'Maria', dataNasterii: '2017-07-28', inaltimeCm: 137, numarMatricol: '2024/0112', clasa: 'a III-a' },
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
    copil: { prenume: 'Andrei', dataNasterii: '2016-01-20', inaltimeCm: 142, numarMatricol: '2023/0231', clasa: 'a IV-a' },
    consimtamant: '2026-09-14',
  }),
  demoProfil({
    nr: 4,
    prenume: 'Elena',
    nume: 'Radu',
    email: 'elena.radu@email.com',
    adresaAcasa: 'Str. Teilor 21',
    vehicul: { marca: 'Renault', model: 'Clio', anFabricatie: 2018, culoare: 'Roșu', numarLocuri: 5, numarInmatriculare: 'SB 63 ERD', locuriScaunCopii: 1 },
    copil: { prenume: 'Sofia', dataNasterii: '2018-03-19', inaltimeCm: 124, numarMatricol: '2024/0098', clasa: 'a II-a' },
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
    copil: { prenume: 'David', dataNasterii: '2016-08-11', inaltimeCm: 138, numarMatricol: '2023/0305', clasa: 'a IV-a' },
    consimtamant: '2026-09-17',
  }),
  demoProfil({
    nr: 6,
    prenume: 'Cristina',
    nume: 'Munteanu',
    email: 'cristina.munteanu@email.com',
    adresaAcasa: 'Str. Salcâmilor 17',
    vehicul: { marca: 'Toyota', model: 'RAV4', anFabricatie: 2022, culoare: 'Argintiu', numarLocuri: 5, numarInmatriculare: 'SB 72 CRM', locuriScaunCopii: 2 },
    copil: { prenume: 'Teodora', dataNasterii: '2016-11-18', inaltimeCm: 139, numarMatricol: '2023/0144', clasa: 'a IV-a' },
    consimtamant: '2026-09-14',
  }),
  demoProfil({
    nr: 7,
    prenume: 'Bogdan',
    nume: 'Stan',
    email: 'bogdan.stan@email.com',
    adresaAcasa: 'Str. Bujorilor 9',
    vehicul: { marca: 'Hyundai', model: 'Tucson', anFabricatie: 2021, culoare: 'Verde', numarLocuri: 5, numarInmatriculare: 'SB 34 BGS', locuriScaunCopii: 2 },
    copil: { prenume: 'Matei', dataNasterii: '2016-04-02', inaltimeCm: 144, numarMatricol: '2023/0176', clasa: 'a IV-a' },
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
    copil: { prenume: 'Daria', dataNasterii: '2019-06-07', inaltimeCm: 121, numarMatricol: '2025/0063', clasa: 'a I-a' },
    consimtamant: '2026-09-15',
  }),
  demoProfil({
    nr: 9,
    prenume: 'Vlad',
    nume: 'Georgescu',
    email: 'vlad.georgescu@email.com',
    adresaAcasa: 'Str. Narciselor 2',
    vehicul: { marca: 'Skoda', model: 'Kodiaq', anFabricatie: 2023, culoare: 'Negru', numarLocuri: 7, numarInmatriculare: 'SB 81 VLG', locuriScaunCopii: 3 },
    copil: { prenume: 'Rareș', dataNasterii: '2016-12-01', inaltimeCm: 145, numarMatricol: '2022/0289', clasa: 'a IV-a' },
    consimtamant: '2026-09-16',
  }),
  demoProfil({
    nr: 10,
    prenume: 'Raluca',
    nume: 'Dinu',
    email: 'raluca.dinu@email.com',
    adresaAcasa: 'Str. Florilor 30',
    vehicul: { marca: 'Kia', model: 'Ceed', anFabricatie: 2020, culoare: 'Alb', numarLocuri: 5, numarInmatriculare: 'SB 26 RLD', locuriScaunCopii: 1 },
    copil: { prenume: 'Ilinca', dataNasterii: '2017-09-10', inaltimeCm: 136, numarMatricol: '2024/0157', clasa: 'a III-a' },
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
    copil: { prenume: 'Tudor', dataNasterii: '2017-05-22', inaltimeCm: 135, numarMatricol: '2024/0202', clasa: 'a III-a' },
    consimtamant: '2026-09-17',
  }),
  demoProfil({
    nr: 12,
    prenume: 'Monica',
    nume: 'Barbu',
    email: 'monica.barbu@email.com',
    adresaAcasa: 'Aleea Parcului 4',
    vehicul: { marca: 'Peugeot', model: '3008', anFabricatie: 2021, culoare: 'Bordo', numarLocuri: 5, numarInmatriculare: 'SB 40 MNB', locuriScaunCopii: 2 },
    copil: { prenume: 'Irina', dataNasterii: '2017-01-30', inaltimeCm: 133, numarMatricol: '2024/0219', clasa: 'a III-a' },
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
    copil: { prenume: 'Ștefan', dataNasterii: '2016-10-25', inaltimeCm: 143, numarMatricol: '2022/0318', clasa: 'a IV-a' },
    consimtamant: '2026-09-14',
  }),
  demoProfil({
    nr: 14,
    prenume: 'Adriana',
    nume: 'Lupu',
    email: 'adriana.lupu@email.com',
    adresaAcasa: 'Str. Cireșilor 19',
    vehicul: { marca: 'Volkswagen', model: 'Golf', anFabricatie: 2019, culoare: 'Roșu', numarLocuri: 5, numarInmatriculare: 'SB 68 ADL', locuriScaunCopii: 1 },
    copil: { prenume: 'Sara', dataNasterii: '2020-04-12', inaltimeCm: 117, numarMatricol: '2025/0031', clasa: 'pregătitoare' },
    consimtamant: null,
  }),
  demoProfil({
    nr: 15,
    prenume: 'Gabriel',
    nume: 'Neagu',
    email: 'gabriel.neagu@email.com',
    adresaAcasa: 'Str. Merilor 7',
    vehicul: { marca: 'Honda', model: 'CR-V', anFabricatie: 2020, culoare: 'Gri', numarLocuri: 5, numarInmatriculare: 'SB 93 GBN', locuriScaunCopii: 2 },
    copil: { prenume: 'Victor', dataNasterii: '2017-08-23', inaltimeCm: 141, numarMatricol: '2023/0267', clasa: 'a III-a' },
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
