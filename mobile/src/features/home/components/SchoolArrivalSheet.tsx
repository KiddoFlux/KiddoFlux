import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { Check, X } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { PressableScale } from '@/components/ui/PressableScale';
import type { ProfilParinte } from '@/types/profil';
import {
  inregistreazaConfirmareProximitate,
  inregistreazaConfirmareQr,
  type CursaGrup,
} from '@/types/cursa';
import { colors } from '@/theme/colors';
import { ICON_STROKE_WIDTH } from '@/theme/icons';

import {
  DURATA_OPRIRII_MS,
  PROGRES_PROXIMITATE_INITIAL,
  copiiCursaCareNecesitaQr,
  evalueazaCitireLocatie,
  gasesteCoordonateScoala,
  type CitireLocatie,
  type EvaluareProximitate,
  type ProgresProximitate,
} from '../schoolArrival';

type SchoolArrivalSheetProps = {
  onClose: () => void;
  cursa: CursaGrup | null;
  profil: ProfilParinte;
  profiluri: readonly ProfilParinte[];
};

function mesajEroare(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function textProximitate(stare: EvaluareProximitate['stare']): string {
  switch (stare) {
    case 'in afara':
      return 'Apropie-te la maximum 50 m de școală.';
    case 'precizie slaba':
      return 'Așteptăm o locație mai precisă.';
    case 'in miscare':
      return 'Oprește mașina pentru a începe numărătoarea.';
    case 'validata':
      return 'Staționarea de 10 secunde a fost detectată.';
    case 'numaratoare':
      return 'Rămâi oprit în zona școlii timp de 10 secunde.';
  }
}

export function SchoolArrivalSheet({
  onClose,
  cursa,
  profil,
  profiluri,
}: SchoolArrivalSheetProps) {
  const insets = useSafeAreaInsets();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [qrValidatiCopii, setQrValidatiCopii] = useState<Set<string>>(
    () => new Set(cursa?.qrConfirmatCopilIds ?? []),
  );
  const [qrCititPentruCopilId, setQrCititPentruCopilId] = useState<
    string | null
  >(null);
  const [proximitateAtinsa, setProximitateAtinsa] = useState(false);
  const [proximitateValidataLocal, setProximitateValidata] = useState(
    Boolean(cursa?.proximitateConfirmataLa),
  );
  const proximitateValidata =
    proximitateValidataLocal || Boolean(cursa?.proximitateConfirmataLa);
  const [salvareQrInCurs, setSalvareQrInCurs] = useState(false);
  const [salvareProximitateInCurs, setSalvareProximitateInCurs] =
    useState(false);
  const [eroareSalvare, setEroareSalvare] = useState<string | null>(null);
  const [eroareLocatie, setEroareLocatie] = useState<string | null>(null);
  const [permisiuneLocatie, setPermisiuneLocatie] =
    useState<Location.LocationPermissionResponse | null>(null);
  const [serviciiLocatieActive, setServiciiLocatieActive] = useState<
    boolean | null
  >(null);
  const [verificaPermisiune, setVerificaPermisiune] = useState(true);
  const [locatieCitita, setLocatieCitita] = useState(false);
  const [progres, setProgres] = useState<ProgresProximitate>(
    PROGRES_PROXIMITATE_INITIAL,
  );
  const [stareProximitate, setStareProximitate] =
    useState<EvaluareProximitate['stare']>('precizie slaba');
  const [incercareLocatie, setIncercareLocatie] = useState(0);

  const coordonateScoala = useMemo(
    () => gasesteCoordonateScoala(profil.scoala),
    [profil.scoala],
  );
  const cursaId = cursa?.id;
  const copiiQrNecesari = useMemo(
    () => (cursa ? copiiCursaCareNecesitaQr(cursa, profiluri) : []),
    [cursa, profiluri],
  );
  const idCopiiQrNecesari = useMemo(
    () => copiiQrNecesari.map((copil) => copil.id),
    [copiiQrNecesari],
  );
  const idQrConfirmati = new Set([
    ...qrValidatiCopii,
    ...(cursa?.qrConfirmatCopilIds ?? []),
  ]);
  const copilQrUrmator = copiiQrNecesari.find(
    (copil) => !idQrConfirmati.has(copil.id),
  );
  const necesitaQr = copiiQrNecesari.length > 0;
  const cursaConfirmata = proximitateValidata && !copilQrUrmator;

  const abonamentLocatie = useRef<Location.LocationSubscription | null>(null);
  const progresRef = useRef(PROGRES_PROXIMITATE_INITIAL);
  const ocupatQr = useRef(false);
  const ocupatProximitate = useRef(false);
  const salveazaQr = async (copilId: string) => {
    if (!cursaId || idQrConfirmati.has(copilId) || ocupatQr.current) {
      return;
    }
    ocupatQr.current = true;
    setSalvareQrInCurs(true);
    setEroareSalvare(null);
    try {
      await inregistreazaConfirmareQr(cursaId, copilId, idCopiiQrNecesari);
      setQrValidatiCopii((actuale) => new Set([...actuale, copilId]));
      setQrCititPentruCopilId(null);
    } catch (error) {
      setEroareSalvare(
        `Codul a fost citit, dar confirmarea nu s-a salvat: ${mesajEroare(error)}`,
      );
    } finally {
      ocupatQr.current = false;
      setSalvareQrInCurs(false);
    }
  };

  const salveazaProximitate = useCallback(async () => {
    if (!cursaId || proximitateValidata || ocupatProximitate.current) return;
    ocupatProximitate.current = true;
    setSalvareProximitateInCurs(true);
    setEroareSalvare(null);
    try {
      await inregistreazaConfirmareProximitate(cursaId, idCopiiQrNecesari);
      setProximitateValidata(true);
    } catch (error) {
      setEroareSalvare(
        `Staționarea a fost detectată, dar confirmarea nu s-a salvat: ${mesajEroare(error)}`,
      );
    } finally {
      ocupatProximitate.current = false;
      setSalvareProximitateInCurs(false);
    }
  }, [cursaId, idCopiiQrNecesari, proximitateValidata]);

  const salveazaProximitateRef = useRef(salveazaProximitate);
  useEffect(() => {
    salveazaProximitateRef.current = salveazaProximitate;
  }, [salveazaProximitate]);

  useEffect(() => {
    if (
      !cursaId ||
      cursa?.copii.length === 0 ||
      !coordonateScoala ||
      proximitateValidata ||
      proximitateAtinsa
    ) {
      return;
    }

    let activ = true;

    const pornesteMonitorizarea = async () => {
      try {
        const serviciiActive = await Location.hasServicesEnabledAsync();
        if (!activ) return;
        setServiciiLocatieActive(serviciiActive);
        if (!serviciiActive) {
          setVerificaPermisiune(false);
          setEroareLocatie('Serviciile de localizare sunt dezactivate.');
          return;
        }

        let permisiune = await Location.getForegroundPermissionsAsync();
        if (!permisiune.granted && permisiune.canAskAgain) {
          permisiune = await Location.requestForegroundPermissionsAsync();
        }
        if (!activ) return;
        setPermisiuneLocatie(permisiune);
        if (!permisiune.granted) {
          setVerificaPermisiune(false);
          return;
        }

        const abonament = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Highest,
            timeInterval: 1_000,
            distanceInterval: 0,
          },
          (location) => {
            if (!activ || !coordonateScoala) return;
            setLocatieCitita(true);
            const citire: CitireLocatie = {
              lat: location.coords.latitude,
              lng: location.coords.longitude,
              acuratete: location.coords.accuracy,
              viteza: location.coords.speed,
            };
            const evaluare = evalueazaCitireLocatie(
              progresRef.current,
              citire,
              coordonateScoala,
              performance.now(),
            );
            progresRef.current = evaluare.progres;
            setProgres(evaluare.progres);
            setStareProximitate(evaluare.stare);

            if (evaluare.stare === 'validata') {
              setProximitateAtinsa(true);
              abonamentLocatie.current?.remove();
              abonamentLocatie.current = null;
              void salveazaProximitateRef.current();
            }
          },
          (reason) => {
            if (!activ) return;
            setEroareLocatie(`Nu s-a putut citi locația: ${reason}`);
            setVerificaPermisiune(false);
          },
        );
        if (!activ) {
          abonament.remove();
          return;
        }
        abonamentLocatie.current = abonament;
        setVerificaPermisiune(false);
      } catch (error) {
        if (!activ) return;
        setEroareLocatie(
          `Nu s-a putut porni verificarea locației: ${mesajEroare(error)}`,
        );
        setVerificaPermisiune(false);
      }
    };

    void pornesteMonitorizarea();
    return () => {
      activ = false;
      abonamentLocatie.current?.remove();
      abonamentLocatie.current = null;
    };
  }, [
    cursaId,
    cursa?.copii.length,
    coordonateScoala,
    proximitateAtinsa,
    proximitateValidata,
    incercareLocatie,
  ]);

  const reincercaLocatia = () => {
    setVerificaPermisiune(true);
    setEroareLocatie(null);
    setIncercareLocatie((count) => count + 1);
  };

  const seconds = Math.min(
    DURATA_OPRIRII_MS / 1_000,
    proximitateValidata
      ? DURATA_OPRIRII_MS / 1_000
      : Math.floor(progres.durataMs / 1_000),
  );
  const progressPercent = Math.min(
    100,
    proximitateValidata ? 100 : (progres.durataMs / DURATA_OPRIRII_MS) * 100,
  );

  const deschideSetari = async () => {
    try {
      await Linking.openSettings();
    } catch (error) {
      setEroareLocatie(
        `Setările nu s-au putut deschide: ${mesajEroare(error)}`,
      );
    }
  };

  const afiseazaQr = () => {
    if (!necesitaQr) return null;
    if (!copilQrUrmator) {
      return (
        <View className="flex-row items-center gap-2 rounded-2xl bg-emerald-100 p-3">
          <Check
            size={20}
            color={colors.navy}
            strokeWidth={ICON_STROKE_WIDTH}
          />
          <AppText className="flex-1 text-[14px] text-navy">
            Toate confirmările QR necesare au fost salvate.
          </AppText>
        </View>
      );
    }
    if (qrCititPentruCopilId === copilQrUrmator.id) {
      return (
        <View className="gap-2">
          <AppText className="text-[14px] text-white">
            Cod detectat pentru {copilQrUrmator.prenume}.{' '}
            {salvareQrInCurs
              ? 'Se salvează confirmarea.'
              : 'Confirmă salvarea pentru a continua.'}
          </AppText>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={`Salvează confirmarea QR pentru ${copilQrUrmator.prenume}`}
            disabled={salvareQrInCurs}
            onPress={() => void salveazaQr(copilQrUrmator.id)}
            className="h-12 items-center justify-center rounded-full bg-mint"
          >
            <AppText className="font-bold text-[15px] text-navy">
              {salvareQrInCurs ? 'Se salvează…' : 'Salvează confirmarea QR'}
            </AppText>
          </PressableScale>
        </View>
      );
    }
    if (!cameraPermission) {
      return (
        <AppText className="text-[14px] text-white">
          Se verifică accesul la cameră…
        </AppText>
      );
    }
    if (!cameraPermission.granted) {
      return (
        <View className="gap-2">
          <AppText className="text-[14px] text-white">
            Permite camera pentru scanarea codului copilului.
          </AppText>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={
              cameraPermission.canAskAgain
                ? 'Permite accesul la cameră'
                : 'Deschide setările aplicației'
            }
            onPress={
              cameraPermission.canAskAgain
                ? () => void requestCameraPermission()
                : () => void deschideSetari()
            }
            className="h-12 items-center justify-center rounded-full bg-mint"
          >
            <AppText className="font-bold text-[15px] text-navy">
              {cameraPermission.canAskAgain
                ? 'Permite camera'
                : 'Deschide setările'}
            </AppText>
          </PressableScale>
        </View>
      );
    }

    return (
      <View className="gap-2">
        <AppText className="text-[14px] text-white">
          Scanează codul pentru {copilQrUrmator.prenume}.
        </AppText>
        <View className="h-44 overflow-hidden rounded-2xl">
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            onBarcodeScanned={
              salvareQrInCurs
                ? undefined
                : () => {
                    setQrCititPentruCopilId(copilQrUrmator.id);
                    void salveazaQr(copilQrUrmator.id);
                  }
            }
          />
        </View>
      </View>
    );
  };

  const mesajLocatie = proximitateValidata
    ? 'Proximitatea a fost validată și salvată.'
    : proximitateAtinsa
      ? 'Staționarea a fost detectată; confirmarea trebuie salvată.'
      : eroareLocatie
        ? eroareLocatie
        : verificaPermisiune
          ? 'Se solicită accesul la locație…'
          : permisiuneLocatie && !permisiuneLocatie.granted
            ? 'Permite accesul la locație pentru verificarea sosirii.'
            : !locatieCitita
              ? 'Se așteaptă semnal GPS…'
              : textProximitate(stareProximitate);

  const trebuieActiuneLocatie =
    !proximitateValidata &&
    !proximitateAtinsa &&
    (Boolean(eroareLocatie) ||
      Boolean(permisiuneLocatie && !permisiuneLocatie.granted));
  const necesitaSetariLocatie =
    serviciiLocatieActive === false ||
    Boolean(
      permisiuneLocatie &&
      !permisiuneLocatie.granted &&
      !permisiuneLocatie.canAskAgain,
    );

  return (
    <Modal
      visible
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-ink">
        <View
          className="flex-row items-center gap-3 px-5 pb-3"
          style={{ paddingTop: insets.top + 12 }}
        >
          <AppText
            accessibilityRole="header"
            numberOfLines={1}
            className="flex-1 text-[22px] text-mint"
          >
            Confirmă sosirea la școală
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Închide verificarea sosirii"
            onPress={onClose}
            className="h-12 w-12 items-center justify-center rounded-full bg-ink/60"
          >
            <X size={22} color={colors.mint} strokeWidth={ICON_STROKE_WIDTH} />
          </Pressable>
        </View>

        {!cursa ? (
          <View className="flex-1 items-center justify-center gap-4 px-8">
            <AppText className="text-center text-[17px] text-white">
              Nu există o cursă spre școală condusă de tine pentru astăzi.
            </AppText>
            <AppText className="text-center text-[14px] text-white">
              Locația nu a fost pornită.
            </AppText>
          </View>
        ) : cursa.copii.length === 0 ? (
          <View className="flex-1 items-center justify-center px-8">
            <AppText className="text-center text-[17px] text-white">
              Cursa nu conține copii, deci sosirea nu poate fi confirmată.
            </AppText>
          </View>
        ) : !coordonateScoala ? (
          <View className="flex-1 items-center justify-center px-8">
            <AppText className="text-center text-[17px] text-white">
              Nu am găsit coordonatele școlii din profil. Sosirea nu poate fi
              verificată.
            </AppText>
          </View>
        ) : (
          <ScrollView
            className="flex-1"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'flex-end',
              paddingHorizontal: 20,
              paddingTop: 12,
              paddingBottom: insets.bottom + 20,
            }}
          >
            <View className="gap-4">
              {cursaConfirmata ? (
                <View
                  accessibilityLiveRegion="polite"
                  className="items-center gap-2 rounded-[24px] bg-emerald-100 p-5"
                >
                  <Check
                    size={28}
                    color={colors.navy}
                    strokeWidth={ICON_STROKE_WIDTH}
                  />
                  <AppText
                    accessibilityRole="header"
                    className="text-center text-[20px] text-navy"
                  >
                    Sosire confirmată
                  </AppText>
                </View>
              ) : null}

              {!cursaConfirmata ? (
                <View className="gap-3">
                  {necesitaQr ? (
                    <AppText className="text-[14px] text-white">
                      Scanează câte un cod pentru fiecare copil sub 12 ani sau
                      cu data nașterii necompletată.
                    </AppText>
                  ) : (
                    <AppText className="text-[14px] text-white">
                      Toți copiii au cel puțin 12 ani; este necesară doar
                      proximitatea.
                    </AppText>
                  )}
                  {afiseazaQr()}
                </View>
              ) : null}

              <View className="gap-3 rounded-[24px] bg-white p-4">
                <AppText
                  accessibilityLiveRegion="polite"
                  className="text-[15px] text-navy"
                >
                  {mesajLocatie}
                </AppText>
                <View
                  accessibilityRole="progressbar"
                  accessibilityLabel="Timp de staționare lângă școală"
                  accessibilityValue={{
                    min: 0,
                    max: DURATA_OPRIRII_MS / 1_000,
                    now: seconds,
                    text: `${seconds} din 10 secunde`,
                  }}
                  className="h-2 overflow-hidden rounded-full bg-slate-200"
                >
                  <View
                    className="h-full rounded-full bg-navy"
                    style={{ width: `${progressPercent}%` }}
                  />
                </View>
                <AppText className="text-[13px] text-navy">
                  {proximitateValidata
                    ? 'Proximitate: validată'
                    : `Proximitate: ${seconds} / 10 secunde`}
                </AppText>
                {necesitaQr ? (
                  <AppText className="text-[13px] text-navy">
                    Confirmări QR:{' '}
                    {
                      copiiQrNecesari.filter((copil) =>
                        idQrConfirmati.has(copil.id),
                      ).length
                    }{' '}
                    / {copiiQrNecesari.length}
                  </AppText>
                ) : null}
                <AppText className="text-[12px] text-navy">
                  Locația este folosită doar cât timp acest ecran este deschis.
                  Nu se salvează coordonate sau trasee.
                </AppText>

                {trebuieActiuneLocatie ? (
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={
                      necesitaSetariLocatie
                        ? 'Deschide setările locației'
                        : 'Încearcă din nou accesul la locație'
                    }
                    onPress={
                      necesitaSetariLocatie
                        ? () => void deschideSetari()
                        : reincercaLocatia
                    }
                    className="h-12 items-center justify-center rounded-full bg-mint"
                  >
                    <AppText className="font-bold text-[14px] text-navy">
                      {necesitaSetariLocatie
                        ? 'Deschide setările'
                        : 'Încearcă din nou'}
                    </AppText>
                  </PressableScale>
                ) : null}

                {proximitateAtinsa && !proximitateValidata ? (
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel="Salvează validarea proximității"
                    disabled={salvareProximitateInCurs}
                    onPress={() => void salveazaProximitate()}
                    className="h-12 items-center justify-center rounded-full bg-mint"
                  >
                    <AppText className="font-bold text-[14px] text-navy">
                      {salvareProximitateInCurs
                        ? 'Se salvează…'
                        : 'Salvează proximitatea'}
                    </AppText>
                  </PressableScale>
                ) : null}
              </View>

              {eroareSalvare ? (
                <AppText
                  accessibilityRole="alert"
                  className="text-center text-[14px] text-red-200"
                >
                  {eroareSalvare}
                </AppText>
              ) : null}
            </View>
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}
