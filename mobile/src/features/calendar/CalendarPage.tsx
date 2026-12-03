import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';

import { combinaProfilCuDemo } from '@/data/demoProfiluri';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  cursaLaCalendarRide,
  preiaCursa,
  raporteazaLipsaSofer,
  subscribeCurse,
  type CursaGrup,
} from '@/types/cursa';
import type { Disponibilitate } from '@/types/disponibilitate';
import type { ZiSaptamana } from '@/types/profil';
import { potrivesteCurseSaptamana } from '@/utils/matching';
import { isWeekScheduleFinal, PLANNING_DEADLINE_HOUR } from '@/utils/schedule';

import { subscribeWeekPlan } from '../plan-rides/planStorage';
import type { WeekPlan } from '../plan-rides/types';
import { CalendarScreen } from './CalendarScreen';
import {
  addWeeks,
  getScheduleDate,
  getWeekDays,
  startOfWeek,
  toISODate,
} from './dateUtils';
import { mockMyChildrenIds } from './mockData';
import { mergePublishedRides } from './publishedRides';

const DAY_NAMES: readonly (ZiSaptamana | null)[] = [
  null,
  'luni',
  'marți',
  'miercuri',
  'joi',
  'vineri',
  null,
];

function weekPlanToDisponibilitate(
  parentId: string,
  weekStart: string,
  plan: WeekPlan,
): Disponibilitate {
  return {
    parinteId: parentId,
    saptamana: weekStart,
    adresaAcasa: plan.homeAddress,
    curse: plan.rides.map((r) => {
      const [y, m, d] = r.date.split('-').map(Number);
      const zi = DAY_NAMES[new Date(y, m - 1, d).getDay()] ?? 'luni';
      return {
        data: r.date,
        zi,
        directie: r.direction === 'toSchool' ? 'spreScoala' : 'spreCasa',
        oraPlecare: r.departureTime,
        oraSosire: r.arrivalTime,
        locuriDisponibile: r.seats,
      };
    }),
    actualizatLa: null,
  };
}

/** Supplies the Calendar's data and actions. CalendarScreen only draws them. */
export function CalendarPage() {
  const { profil } = useAuth();
  const [today] = useState(() => new Date());
  const [firestoreCurse, setFirestoreCurse] = useState<CursaGrup[]>([]);
  const [plans, setPlans] = useState<readonly (WeekPlan | null)[]>([
    null,
    null,
  ]);
  const [alertedRideIds, setAlertedRideIds] = useState<readonly string[]>([]);
  const [takenRideIds, setTakenRideIds] = useState<readonly string[]>([]);

  const parentId = profil?.id;
  // This week and next week, as Monday dates ("YYYY-MM-DD").
  const weeks = useMemo(() => {
    const monday = startOfWeek(today);
    return [monday, addWeeks(monday, 1)].map((start) => ({
      start: toISODate(start),
      dates: new Set(getWeekDays(start).map(toISODate)),
    }));
  }, [today]);

  useEffect(() => {
    const unsubscribe = subscribeCurse((curse) => setFirestoreCurse(curse));
    return () => unsubscribe();
  }, []);

  // Live: a plan published on the planning page shows up here right away.
  useEffect(() => {
    if (!parentId) return;

    const unsubscribes = weeks.map(({ start }, index) =>
      subscribeWeekPlan(parentId, start, (plan) =>
        setPlans((current) =>
          current.map((existing, i) => (i === index ? plan : existing)),
        ),
      ),
    );
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  }, [parentId, weeks]);

  const publishedPlans = weeks.flatMap(({ dates }, index) => {
    const plan = plans[index];
    return plan ? [{ weekDates: dates, plan }] : [];
  });

  // Fallback local rulat cu algoritmul de potrivire cand Firestore nu are curse pentru acest parinte.
  const localMatchedCurse = useMemo(() => {
    const profiluri = combinaProfilCuDemo(profil);
    return weeks.flatMap(({ start }, index) => {
      const plan = plans[index];
      const disp =
        plan && parentId
          ? [weekPlanToDisponibilitate(parentId, start, plan)]
          : undefined;
      return potrivesteCurseSaptamana({
        profiluri,
        optiuni: { luneaSaptamanii: start, disponibilitati: disp },
      }).curse;
    });
  }, [profil, parentId, weeks, plans]);

  const weekDatesAll = useMemo(() => {
    const set = new Set<string>();
    for (const w of weeks) {
      for (const d of w.dates) set.add(d);
    }
    return set;
  }, [weeks]);

  const relevantCurse = useMemo(() => {
    const esteRelevanta = (c: CursaGrup) => {
      if (!weekDatesAll.has(c.data)) return false;
      if (!parentId) return true;
      return (
        c.soferId === parentId ||
        c.copii.some((copil) => copil.parinteId === parentId) ||
        c.necesitaInlocuitor
      );
    };

    const dinFirestore = firestoreCurse.filter(esteRelevanta);
    if (dinFirestore.length > 0) {
      return { source: dinFirestore, isFirestore: true };
    }
    return {
      source: localMatchedCurse.filter(esteRelevanta),
      isFirestore: false,
    };
  }, [firestoreCurse, localMatchedCurse, parentId, weekDatesAll]);

  const baseCalendarRides = useMemo(
    () =>
      relevantCurse.source.map((c) =>
        cursaLaCalendarRide(c, parentId ?? 'parinte-01'),
      ),
    [relevantCurse.source, parentId],
  );

  const rides = mergePublishedRides(baseCalendarRides, publishedPlans).map(
    (ride) =>
      takenRideIds.includes(ride.id)
        ? { ...ride, driverName: null, needsReplacement: false }
        : {
            ...ride,
            needsReplacement:
              ride.needsReplacement || alertedRideIds.includes(ride.id),
          },
  );

  const myChildrenIds = useMemo(() => {
    if (!profil) return mockMyChildrenIds;
    return [`copil-${profil.id}`];
  }, [profil]);

  const handleReportCannotDrive = (rideId: string) => {
    setAlertedRideIds((current) => [...current, rideId]);
    if (relevantCurse.isFirestore) {
      void raporteazaLipsaSofer(rideId).catch(() => {});
    }
  };

  const handleTakeOverRide = (rideId: string) => {
    setTakenRideIds((current) => [...current, rideId]);
    if (relevantCurse.isFirestore && profil) {
      void preiaCursa(rideId, profil).catch(() => {});
    }
  };

  return (
    <CalendarScreen
      rides={rides}
      myChildrenIds={myChildrenIds}
      firstWeekDate={today}
      initialDate={getScheduleDate(today)}
      nextWeekNote={
        isWeekScheduleFinal(today)
          ? null
          : `Se finalizează duminică, ora ${PLANNING_DEADLINE_HOUR}:00`
      }
      now={startOfWeek(today)}
      onPlanRides={() => router.push('/planifica')}
      onReportCannotDrive={handleReportCannotDrive}
      onTakeOverRide={handleTakeOverRide}
    />
  );
}
