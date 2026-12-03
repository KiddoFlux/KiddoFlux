import type { Coordonate, Scoala } from './types';

/** Aceeasi scoala pentru toate cele 15 profiluri. */
export const SCOALA: Scoala = {
  denumire: 'Scoala Gimnaziala Ion Luca Caragiale Sibiu',
  adresa: 'Strada Vasile Alecsandri 10, 550372 Sibiu',
};

/** Coordonatele fictive ale scolii (Sibiu, Str. Vasile Alecsandri 10). */
export const COORDONATE_SCOALA: Coordonate = {
  lat: 45.7926,
  lng: 24.1518,
};

/** Colectia Firestore cu profilurile parintilor. */
export const COLECTIE_PARINTI = 'parinti';

/** Colectia Firestore cu cursele de grup programate. */
export const COLECTIE_CURSE = 'curse';

/** Codul de acces comun tuturor conturilor demo (parola din Firebase Auth; minim 6 caractere). */
export const COD_DEMO = '123456';

/** Domeniul adreselor de email sintetice folosite pentru autentificare. */
export const DOMENIU_EMAIL_AUTENTIFICARE = 'demo.kiddoflux.ro';

/** Copiii sub aceasta inaltime au nevoie de scaun auto omologat (cerinte, sectiunea 6.2). */
export const INALTIME_SCAUN_AUTO_CM = 135;

/** Copiii intre 105 cm si 134 cm pot folosi inaltator auto omologat (standard R129 / i-Size). */
export const INALTIME_INALTATOR_MIN_CM = 105;

/** Intervalul in zile la care parintii trebuie sa declare din nou inaltimea copilului (lunar). */
export const INTERVAL_DECLARARE_LUNARA_ZILE = 30;

/** Subcolectia `parinti/{uid}/disponibilitati/{saptamana}` cu planul saptamanal al parintelui. */
export const SUBCOLECTIE_DISPONIBILITATI = 'disponibilitati';

/** Minimum de curse oferite de un parinte pe saptamana (din 10: 5 zile × dimineata/dupa-amiaza). */
export const CURSE_MIN = 3;

/** Maximum de curse atribuite unui parinte pe saptamana. */
export const CURSE_MAX = 5;

/** Limita implicita de copii transportati intr-o singura masina. */
export const MAX_COPII_IN_MASINA = 4;

/** Ocol maxim admis fata de drumul direct la scoala (in minute). */
export const OCOL_MAX_MINUTE = 6;

/** Raza maxima de potrivire intre domiciliul soferului si al copilului (in metri). */
export const RAZA_MAXIMA_POTRIVIRE_METRI = 3500;

/** Viteza medie urbana folosita pentru estimarea offline a timpilor de deplasare. */
export const VITEZA_MEDIE_URBANA_KMH = 25;

/** Timp de stationare (imbarcare/debarcare) la fiecare oprire intermediara, in minute. */
export const DURATA_PRELUARE_MIN = 1;

/** Ora implicita de sosire la poarta scolii dimineata. */
export const ORA_LIMITA_SCOALA = '07:55';

/** Ora implicita de plecare de la scoala dupa-amiaza. */
export const ORA_PLECARE_DUPA_AMIAZA = '14:30';
