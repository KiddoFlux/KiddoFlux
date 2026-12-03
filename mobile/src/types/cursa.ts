import {
  collection,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  updateDoc,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';

import type { AvatarTone } from '@/components/ui/Avatar';
import type { CalendarRide } from '@/features/calendar/types';
import type { NextRide } from '@/features/home/types';
import { db } from '@/lib/firebase';
import type { DirectieCursa } from '@/types/disponibilitate';
import type { ProfilParinte, ZiSaptamana } from '@/types/profil';
import type { Child } from '@/types/ride';
import type { TimeString } from '@/utils/time';

export const COLECTIE_CURSE = 'curse';

export type CopilCursa = {
  id: string;
  parinteId: string;
  prenume: string;
  initiala: string;
  clasa: string;
  necesitaScaunAuto: boolean;
};

export type OprireCursa = {
  parinteId: string;
  prenumeParinte: string;
  adresa: string;
  lat: number;
  lng: number;
  oraEstimata: string;
  distantaMetri: number;
  copilIds: string[];
};

export type CursaGrup = {
  id: string;
  grupId?: string;
  data: string;
  zi: ZiSaptamana;
  directie: DirectieCursa;
  oraPlecare: string;
  oraSosire: string;
  soferId: string;
  soferNume: string;
  soferPrenume: string;
  soferTelefon: string;
  soferMasina: string;
  locuriTotale: number;
  locuriOcupate: number;
  copii: CopilCursa[];
  opriri?: OprireCursa[];
  distantaTotalaMetri?: number;
  ocolMinute?: number;
  necesitaInlocuitor: boolean;
  qrConfirmatCopilIds?: string[];
  proximitateConfirmataLa?: Timestamp | null;
  sosireConfirmataLa?: Timestamp | null;
};

const TONES: AvatarTone[] = ['peach', 'sage', 'steel'];

export function copilLaAvatarTone(index: number): AvatarTone {
  return TONES[index % TONES.length];
}

/** Asculta live modificarile din colectia Firestore `curse`. */
export function subscribeCurse(
  onChange: (curse: CursaGrup[]) => void,
): Unsubscribe {
  const ref = collection(db, COLECTIE_CURSE);
  return onSnapshot(
    ref,
    (snapshot) => {
      const curse = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<CursaGrup, 'id'>),
      }));
      // Sortam cronologic dupa data si ora plecarii
      curse.sort((a, b) => {
        const cmp = a.data.localeCompare(b.data);
        return cmp !== 0 ? cmp : a.oraPlecare.localeCompare(b.oraPlecare);
      });
      onChange(curse);
    },
    (eroare) => {
      console.warn('Nu s-au putut asculta cursele din Firestore:', eroare);
      onChange([]);
    },
  );
}

/** Formateaza eticheta de zi raportata la ziua de astazi. */
export function formateazaEtichetaZi(
  dataIso: string,
  azi = new Date(),
): string {
  const an = azi.getFullYear();
  const luna = String(azi.getMonth() + 1).padStart(2, '0');
  const zi = String(azi.getDate()).padStart(2, '0');
  const aziIso = `${an}-${luna}-${zi}`;

  const maine = new Date(azi);
  maine.setDate(maine.getDate() + 1);
  const maineAn = maine.getFullYear();
  const maineLuna = String(maine.getMonth() + 1).padStart(2, '0');
  const maineZi = String(maine.getDate()).padStart(2, '0');
  const maineIso = `${maineAn}-${maineLuna}-${maineZi}`;

  if (dataIso === aziIso) return 'azi';
  if (dataIso === maineIso) return 'mâine';

  const d = new Date(dataIso);
  const zile = [
    'duminică',
    'luni',
    'marți',
    'miercuri',
    'joi',
    'vineri',
    'sâmbătă',
  ];
  return zile[d.getDay()] ?? dataIso;
}

/** Transforma o cursa de grup in structura afisata de `NextRideCard` pe Home. */
export function cursaLaNextRide(
  cursa: CursaGrup,
  currentUserId: string,
): NextRide {
  const children: Child[] = cursa.copii.map((copil, idx) => ({
    id: copil.id,
    name: copil.prenume,
    initial: copil.initiala,
    tone: copilLaAvatarTone(idx),
  }));

  const esteSofer = cursa.soferId === currentUserId;

  return {
    dayLabel: formateazaEtichetaZi(cursa.data),
    direction: cursa.directie === 'spreScoala' ? 'toSchool' : 'toHome',
    departureTime: cursa.oraPlecare as TimeString,
    arrivalTime: cursa.oraSosire as TimeString,
    children,
    driverName: esteSofer ? null : cursa.soferPrenume || cursa.soferNume,
  };
}

/** Construieste o cursa implicita personalizata pentru utilizatorul logat cand nu exista inca curse in Firestore. */
export function creeazaFallbackNextRide(profil: ProfilParinte): NextRide {
  const acum = new Date();
  const ora = acum.getHours();
  const minute = acum.getMinutes();
  const oraFormatata = `${String(ora).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

  let dayLabel = 'azi';
  let direction: 'toSchool' | 'toHome' = 'toSchool';
  let departureTime: TimeString = '07:35';
  let arrivalTime: TimeString = '08:00';

  if (oraFormatata < '08:00') {
    dayLabel = 'azi';
    direction = 'toSchool';
    departureTime = '07:35';
    arrivalTime = '08:00';
  } else if (oraFormatata < '15:00') {
    dayLabel = 'azi';
    direction = 'toHome';
    departureTime = '14:30';
    arrivalTime = '15:00';
  } else {
    const ziSaptamana = acum.getDay(); // 5 = Vineri, 6 = Sambata
    dayLabel = ziSaptamana === 5 || ziSaptamana === 6 ? 'luni' : 'mâine';
    direction = 'toSchool';
    departureTime = '07:35';
    arrivalTime = '08:00';
  }

  const esteSoferAstazi = profil.zileDisponibile.length > 0;
  const soferFallback = profil.id === 'parinte-03' ? 'Ioana P.' : 'Mihai D.';

  const child: Child = {
    id: `copil-${profil.id}`,
    name: profil.copil.prenume,
    initial: profil.copil.prenume.charAt(0).toUpperCase(),
    tone: 'peach',
  };

  return {
    dayLabel,
    direction,
    departureTime,
    arrivalTime,
    children: [child],
    driverName: esteSoferAstazi ? null : soferFallback,
  };
}

/** Transforma un document `CursaGrup` in modelul `CalendarRide` pentru tab-ul Calendar. */
export function cursaLaCalendarRide(
  cursa: CursaGrup,
  currentUserId: string,
): CalendarRide {
  const children: Child[] = cursa.copii.map((copil, idx) => ({
    id: copil.id,
    name: copil.prenume,
    initial: copil.initiala,
    tone: copilLaAvatarTone(idx),
  }));

  const esteSofer = cursa.soferId === currentUserId;

  return {
    id: cursa.id,
    date: cursa.data,
    direction: cursa.directie === 'spreScoala' ? 'toSchool' : 'toHome',
    departureTime: cursa.oraPlecare as TimeString,
    arrivalTime: cursa.oraSosire as TimeString,
    driverName: esteSofer ? null : cursa.soferPrenume || cursa.soferNume,
    seatsTaken: cursa.locuriOcupate,
    seatsTotal: cursa.locuriTotale,
    children,
    needsReplacement: cursa.necesitaInlocuitor,
  };
}

/** Marcheaza o cursa din Firestore ca avand nevoie de inlocuitor. */
export async function raporteazaLipsaSofer(cursaId: string): Promise<void> {
  await updateDoc(doc(db, COLECTIE_CURSE, cursaId), {
    necesitaInlocuitor: true,
  });
}

/** Inregistreaza confirmarea QR si marcheaza sosirea daca proximitatea este deja validata. */
export async function inregistreazaConfirmareQr(
  cursaId: string,
  copilId: string,
  copiiQrNecesari: readonly string[],
): Promise<void> {
  const ref = doc(db, COLECTIE_CURSE, cursaId);
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists()) {
      throw new Error('Cursa nu mai există în Firestore.');
    }
    const cursa = snapshot.data();
    const qrIdsExistente: string[] = Array.isArray(cursa.qrConfirmatCopilIds)
      ? cursa.qrConfirmatCopilIds.filter(
          (id: unknown): id is string => typeof id === 'string',
        )
      : [];
    const copilIdsConfirmati = Array.from(
      new Set([...qrIdsExistente, copilId]),
    );
    const toateConfirmarileQrSalvate = copiiQrNecesari.every((id) =>
      copilIdsConfirmati.includes(id),
    );
    transaction.update(ref, {
      qrConfirmatCopilIds: copilIdsConfirmati,
      ...(cursa.proximitateConfirmataLa && toateConfirmarileQrSalvate
        ? { sosireConfirmataLa: serverTimestamp() }
        : {}),
    });
  });
}

/** Inregistreaza proximitatea si marcheaza sosirea daca QR-ul este necesar si deja validat. */
export async function inregistreazaConfirmareProximitate(
  cursaId: string,
  copiiQrNecesari: readonly string[],
): Promise<void> {
  const ref = doc(db, COLECTIE_CURSE, cursaId);
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists()) {
      throw new Error('Cursa nu mai există în Firestore.');
    }
    const cursa = snapshot.data();
    const copilIdsConfirmati: string[] = Array.isArray(
      cursa.qrConfirmatCopilIds,
    )
      ? cursa.qrConfirmatCopilIds.filter(
          (id: unknown): id is string => typeof id === 'string',
        )
      : [];
    const sosireCompleta = copiiQrNecesari.every((id) =>
      copilIdsConfirmati.includes(id),
    );
    transaction.update(ref, {
      proximitateConfirmataLa: serverTimestamp(),
      ...(sosireCompleta ? { sosireConfirmataLa: serverTimestamp() } : {}),
    });
  });
}

/** Preia o cursa din Firestore de catre parintele autentificat. */
export async function preiaCursa(
  cursaId: string,
  profil: ProfilParinte,
): Promise<void> {
  await updateDoc(doc(db, COLECTIE_CURSE, cursaId), {
    soferId: profil.id,
    soferNume: profil.numeComplet,
    soferPrenume: profil.prenume,
    soferTelefon: profil.telefon,
    soferMasina: `${profil.vehicul.marca} ${profil.vehicul.model} (${profil.vehicul.culoare})`,
    locuriTotale: Math.max(1, profil.vehicul.numarLocuri - 1),
    necesitaInlocuitor: false,
  });
}
