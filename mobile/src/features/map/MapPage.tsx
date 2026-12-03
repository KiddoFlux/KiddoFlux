import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Linking } from 'react-native';

import {
  combinaProfilCuDemo,
  COORDONATE_SCOALA_DEMO,
  SCOALA_DEMO,
} from '@/data/demoProfiluri';
import { useAuth } from '@/features/auth/AuthProvider';
import { toISODate } from '@/features/calendar/dateUtils';
import {
  copilLaAvatarTone,
  subscribeCurse,
  type CursaGrup,
} from '@/types/cursa';
import type { ProfilParinte, ZiSaptamana } from '@/types/profil';
import {
  distantaHaversineMetri,
  potrivesteCurseSaptamana,
  rezolvaCoordonateParinte,
} from '@/utils/matching';
import { toMinutes, type TimeString } from '@/utils/time';

import { MapScreen } from './MapScreen';
import type {
  CarpoolParent,
  CarpoolRide,
  LatLng,
  MapPeriod,
  RouteStop,
  School,
  SchoolDay,
} from './types';
import { getSchoolWeek } from './utils';

const SIBIU_CENTER: LatLng = { latitude: 45.7926, longitude: 24.1518 };

const SCHOOL_INFO: School = {
  name: SCOALA_DEMO.denumire,
  shortName: 'ILC Sibiu',
  address: SCOALA_DEMO.adresa,
  city: 'Sibiu',
  coordinate: {
    latitude: COORDONATE_SCOALA_DEMO.lat,
    longitude: COORDONATE_SCOALA_DEMO.lng,
  },
};

const ZI_LA_INDEX: Record<ZiSaptamana, SchoolDay> = {
  luni: 0,
  marți: 1,
  miercuri: 2,
  joi: 3,
  vineri: 4,
};

function toCarpoolParent(p: ProfilParinte, index: number): CarpoolParent {
  const coord = rezolvaCoordonateParinte(p.id, p.coordonate);
  return {
    id: p.id,
    name: p.numeComplet,
    firstName: p.prenume,
    initial: p.prenume.charAt(0).toUpperCase(),
    tone: copilLaAvatarTone(index),
    phone: p.telefon,
    car: `${p.vehicul.marca} ${p.vehicul.model} ${p.vehicul.culoare}`,
    address: p.adresaAcasa,
    home: { latitude: coord.lat, longitude: coord.lng },
    children: [
      {
        id: `copil-${p.id}`,
        name: p.copil.prenume,
        initial: p.copil.prenume.charAt(0).toUpperCase(),
        tone: copilLaAvatarTone(index),
      },
    ],
  };
}

function cursaToCarpoolRide(
  cursa: CursaGrup,
  parentsById: ReadonlyMap<string, CarpoolParent>,
): CarpoolRide | null {
  const driver = parentsById.get(cursa.soferId);
  if (!driver) return null;

  const day = ZI_LA_INDEX[cursa.zi];
  const period: MapPeriod =
    cursa.directie === 'spreScoala' ? 'morning' : 'afternoon';
  const isMorning = period === 'morning';

  const driverStop: RouteStop = {
    id: `pickup-${driver.id}`,
    kind: 'pickup',
    label: `Acasă la ${driver.firstName}`,
    address: driver.address,
    coordinate: driver.home,
    time: (isMorning ? cursa.oraPlecare : cursa.oraSosire) as TimeString,
  };

  const schoolStop: RouteStop = {
    id: 'school',
    kind: 'school',
    label: SCHOOL_INFO.name,
    address: SCHOOL_INFO.address,
    coordinate: SCHOOL_INFO.coordinate,
    time: (isMorning ? cursa.oraSosire : cursa.oraPlecare) as TimeString,
  };

  const intermediateStops: RouteStop[] = (cursa.opriri ?? []).map((op) => ({
    id: `pickup-${op.parinteId}`,
    kind: 'pickup',
    label: `Preluare · ${op.prenumeParinte}`,
    address: op.adresa,
    coordinate: { latitude: op.lat, longitude: op.lng },
    time: op.oraEstimata as TimeString,
  }));

  const stops: RouteStop[] = isMorning
    ? [driverStop, ...intermediateStops, schoolStop]
    : [schoolStop, ...intermediateStops, driverStop];

  const path = stops.map((s) => s.coordinate);

  const computedDistance =
    cursa.distantaTotalaMetri ??
    Math.round(
      path.slice(1).reduce((acc, pt, idx) => {
        const prev = path[idx];
        return (
          acc +
          distantaHaversineMetri(
            { lat: prev.latitude, lng: prev.longitude },
            { lat: pt.latitude, lng: pt.longitude },
          )
        );
      }, 0),
    );

  const durationMinutes = Math.max(
    1,
    toMinutes(cursa.oraSosire as TimeString) -
      toMinutes(cursa.oraPlecare as TimeString),
  );

  return {
    id: cursa.id,
    day,
    period,
    direction: isMorning ? 'toSchool' : 'toHome',
    driver,
    stops,
    children: cursa.copii.map((c, idx) => ({
      id: c.id,
      name: c.prenume,
      initial: c.initiala,
      tone: copilLaAvatarTone(idx),
    })),
    path,
    distanceMeters: computedDistance,
    durationMinutes,
    departureTime: cursa.oraPlecare as TimeString,
    arrivalTime: cursa.oraSosire as TimeString,
  };
}

function callDriver(driver: CarpoolParent) {
  Linking.openURL(`tel:${driver.phone}`).catch(() => {
    Alert.alert('Nu am putut iniția apelul', 'Încearcă din nou.');
  });
}

/** Supplies the map's data and actions. MapScreen only draws them. */
export function MapPage() {
  const { profil } = useAuth();
  const [firestoreCurse, setFirestoreCurse] = useState<CursaGrup[]>([]);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    const unsubscribe = subscribeCurse((curse) => setFirestoreCurse(curse));
    return () => unsubscribe();
  }, []);

  const allProfiluri = useMemo(() => combinaProfilCuDemo(profil), [profil]);
  const allParents = useMemo(
    () => allProfiluri.map((p, idx) => toCarpoolParent(p, idx)),
    [allProfiluri],
  );
  const parentsById = useMemo(
    () => new Map(allParents.map((p) => [p.id, p])),
    [allParents],
  );

  const weekDates = useMemo(() => {
    const days = getSchoolWeek(now);
    return {
      mondayIso: toISODate(days[0]),
      dateSet: new Set(days.map(toISODate)),
    };
  }, [now]);

  const localMatchedCurse = useMemo(
    () =>
      potrivesteCurseSaptamana({
        profiluri: allProfiluri,
        optiuni: { luneaSaptamanii: weekDates.mondayIso },
      }).curse,
    [allProfiluri, weekDates.mondayIso],
  );

  const rides = useMemo(() => {
    const targetId = profil?.id ?? 'parinte-01';
    const esteRelevanta = (c: CursaGrup) =>
      weekDates.dateSet.has(c.data) &&
      (c.soferId === targetId ||
        c.copii.some((copil) => copil.parinteId === targetId));

    const fromFirestore = firestoreCurse.filter(esteRelevanta);
    const sursa =
      fromFirestore.length > 0
        ? fromFirestore
        : localMatchedCurse.filter(esteRelevanta);

    return sursa
      .map((c) => cursaToCarpoolRide(c, parentsById))
      .filter((r): r is CarpoolRide => r !== null);
  }, [
    profil?.id,
    weekDates.dateSet,
    firestoreCurse,
    localMatchedCurse,
    parentsById,
  ]);

  const myChildrenIds = useMemo(() => {
    if (!profil) return ['copil-parinte-01'];
    return [`copil-${profil.id}`];
  }, [profil]);

  return (
    <MapScreen
      rides={rides}
      parents={allParents}
      school={SCHOOL_INFO}
      defaultCenter={SIBIU_CENTER}
      myChildrenIds={myChildrenIds}
      nowMs={now}
      onCallDriver={callDriver}
      onPlanRides={() => router.push('/planifica')}
    />
  );
}
