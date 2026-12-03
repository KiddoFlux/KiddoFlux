import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';

import { combinaProfilCuDemo } from '@/data/demoProfiluri';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  creeazaFallbackNextRide,
  cursaLaNextRide,
  subscribeCurse,
  type CursaGrup,
} from '@/types/cursa';
import {
  luneaSaptamaniiIso,
  potrivesteCurseSaptamana,
} from '@/utils/matching';
import { verificaNecesitateDeclarareInaltime } from '@/utils/scaunAuto';

import { AlertMessageSheet } from './components/AlertMessageSheet';
import { SchoolArrivalSheet } from './components/SchoolArrivalSheet';
import { HomeScreen } from './HomeScreen';
import type { CurrentUser, NextRide } from './types';

function getGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Bună dimineața,';
  if (hour >= 12 && hour < 18) return 'Bună ziua,';
  return 'Bună seara,';
}

/** Supplies the Home page's data and actions. HomeScreen only draws them. */
export function HomePage() {
  const { profil } = useAuth();
  const [curse, setCurse] = useState<CursaGrup[]>([]);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [isArrivalOpen, setIsArrivalOpen] = useState(false);

  const profiluri = useMemo(() => combinaProfilCuDemo(profil), [profil]);

  useEffect(() => {
    const unsubscribe = subscribeCurse((curseFirestore) => {
      setCurse(curseFirestore);
    });
    return () => unsubscribe();
  }, []);

  const cursePotriviteLocal = useMemo(() => {
    if (!profil) return [];
    const acumLocal = new Date();
    const saptamanaViitoare = new Date(acumLocal);
    saptamanaViitoare.setDate(acumLocal.getDate() + 7);
    return [
      ...potrivesteCurseSaptamana({
        profiluri,
        optiuni: { luneaSaptamanii: luneaSaptamaniiIso(acumLocal) },
      }).curse,
      ...potrivesteCurseSaptamana({
        profiluri,
        optiuni: { luneaSaptamanii: luneaSaptamaniiIso(saptamanaViitoare) },
      }).curse,
    ];
  }, [profil, profiluri]);

  // Briefly null while signing out, until the app switches to the login screen.
  if (!profil) return null;

  const user: CurrentUser = {
    id: profil.id,
    name: profil.prenume,
    initial: profil.prenume.charAt(0).toUpperCase(),
    greeting: getGreeting(),
  };

  // Gasim urmatoarea cursa relevanta pentru acest parinte sau copilul sau
  const acum = new Date();
  const aziIso = `${acum.getFullYear()}-${String(acum.getMonth() + 1).padStart(2, '0')}-${String(acum.getDate()).padStart(2, '0')}`;
  const oraCurenta = `${String(acum.getHours()).padStart(2, '0')}:${String(acum.getMinutes()).padStart(2, '0')}`;

  const esteRelevantaPentruProfil = (c: CursaGrup) => {
    const esteSofer = c.soferId === profil.id;
    const copilulParticipa = c.copii.some(
      (copil) =>
        copil.parinteId === profil.id ||
        copil.prenume.toLowerCase() === profil.copil.prenume.toLowerCase(),
    );
    return esteSofer || copilulParticipa;
  };

  const curseActive =
    curse.some(esteRelevantaPentruProfil) ? curse : cursePotriviteLocal;
  const cursaSpreScoalaAzi =
    curse.find(
      (c) =>
        c.data === aziIso &&
        c.directie === 'spreScoala' &&
        c.soferId === profil.id,
    ) ?? null;

  const cursaUrmatoare = curseActive.find((c) => {
    if (c.data < aziIso) return false;
    // Daca este o cursa din ziua de azi care s-a incheiat deja, trecem la urmatoarea
    if (c.data === aziIso && c.oraSosire < oraCurenta) return false;
    return esteRelevantaPentruProfil(c);
  });

  const nextRide: NextRide = cursaUrmatoare
    ? cursaLaNextRide(cursaUrmatoare, profil.id)
    : creeazaFallbackNextRide(profil);

  // Verificam daca parintele are notificari reale (ex: declarare lunara a inaltimii sau consimtamant lipsa)
  const statusInaltime = verificaNecesitateDeclarareInaltime(profil);
  const hasUnreadNotifications =
    statusInaltime.necesita || !profil.consimtamant.acordat;

  const handleOpenNotifications = () => {
    // Redirectioneaza catre profil unde se poate rezolva cerinta
    router.push('/profil');
  };

  return (
    <>
      <HomeScreen
        user={user}
        nextRide={nextRide}
        hasUnreadNotifications={hasUnreadNotifications}
        activeDays={profil.zileDisponibile}
        onOpenProfile={() => router.push('/profil')}
        onOpenNotifications={handleOpenNotifications}
        // The next ride lives in the Calendar tab, so the card opens it.
        onOpenNextRide={() => router.navigate('/calendar')}
        onOpenSchedule={() => router.navigate('/calendar')}
        onOpenMap={() => router.navigate('/harta')}
        onValidateArrival={() => setIsArrivalOpen(true)}
        onReportAlert={() => setIsAlertOpen(true)}
        onPlanRides={() => router.push('/planifica')}
      />
      {isArrivalOpen ? (
        <SchoolArrivalSheet
          onClose={() => setIsArrivalOpen(false)}
          cursa={cursaSpreScoalaAzi}
          profil={profil}
          profiluri={profiluri}
        />
      ) : null}
      {isAlertOpen ? (
        <AlertMessageSheet onClose={() => setIsAlertOpen(false)} />
      ) : null}
    </>
  );
}
