import { useEffect, useMemo, useRef, useState } from 'react';
import { LayoutAnimation, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  TAB_BAR_BOTTOM_GAP,
  TAB_BAR_HEIGHT,
} from '@/components/navigation/TabBar';
import { AppText } from '@/components/ui/AppText';
import { colors } from '@/theme/colors';
import { shadows } from '@/theme/shadows';

import type { DayOption } from './components/DaySelector';
import { EmptyRidesCard } from './components/EmptyRidesCard';
import { HomeMarker } from './components/HomeMarker';
import {
  MapCanvas,
  type MapCanvasHandle,
  type MapLineSpec,
  type MapMarkerSpec,
} from './components/MapCanvas';
import { MapHeader } from './components/MapHeader';
import { PICKUP_MARKER_ANCHOR, PickupMarker } from './components/PickupMarker';
import { RideSheet } from './components/RideSheet';
import { SCHOOL_MARKER_ANCHOR, SchoolMarker } from './components/SchoolMarker';
import { SkinToggle } from './components/SkinToggle';
import { useUserLocation } from './hooks/useUserLocation';
import { loadSavedMapSkin, saveMapSkin } from './skinStorage';
import type {
  CarpoolParent,
  CarpoolRide,
  LatLng,
  MapPeriod,
  MapSkin,
  RouteStop,
  School,
  SchoolDay,
} from './types';
import {
  distanceMeters,
  formatWeekLabel,
  getDefaultDay,
  getDefaultPeriod,
  getSchoolWeek,
  isSameDate,
} from './utils';

const SHEET_GAP = 14;
const FIT_PADDING = 6;
const FIT_SIDE_PADDING = 14;
const NOTE_DURATION_MS = 2500;
/** Closer than this, the user counts as being in the school's city. */
const SAME_CITY_METERS = 25_000;
/** Closer than this, the camera keeps the user in view along with the route. */
const ROUTE_AREA_METERS = 4_000;

const DAY_NAMES = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri'] as const;

/** Animates the next layout change, so the panels grow and shrink smoothly. */
function animateLayout() {
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
}

export type MapScreenProps = {
  rides: readonly CarpoolRide[];
  parents: readonly CarpoolParent[];
  school: School;
  /** Where the map opens before the user's location is known. */
  defaultCenter: LatLng;
  myChildrenIds: readonly string[];
  /** Fixes the clock, for tests. Otherwise the real time is used. */
  nowMs?: number;
  onCallDriver: (driver: CarpoolParent) => void;
  onPlanRides: () => void;
};

function findRide(
  rides: readonly CarpoolRide[],
  day: SchoolDay,
  period: MapPeriod,
) {
  return (
    rides.find((ride) => ride.day === day && ride.period === period) ?? null
  );
}

export function MapScreen({
  rides,
  parents,
  school,
  defaultCenter,
  myChildrenIds,
  nowMs,
  onCallDriver,
  onPlanRides,
}: MapScreenProps) {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapCanvasHandle>(null);
  const userLocation = useUserLocation();

  const [now] = useState(() => nowMs ?? Date.now());
  const week = useMemo(() => getSchoolWeek(now), [now]);
  const [day, setDay] = useState<SchoolDay>(() => getDefaultDay(now));
  const [period, setPeriod] = useState<MapPeriod>(() => getDefaultPeriod(now));
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [isHeaderExpanded, setIsHeaderExpanded] = useState(false);
  const [isSheetExpanded, setIsSheetExpanded] = useState(false);
  const [isMapReady, setIsMapReady] = useState(false);
  const [skin, setSkin] = useState<MapSkin>('mint');
  const [isSkinExpanded, setIsSkinExpanded] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [sheetHeight, setSheetHeight] = useState(0);
  const [note, setNote] = useState<string | null>(null);

  // Load persisted skin from previous app launches
  useEffect(() => {
    let isActive = true;
    loadSavedMapSkin().then((savedSkin) => {
      if (isActive && savedSkin !== 'mint') {
        setSkin(savedSkin);
      }
    });
    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (note === null) return undefined;
    const timer = setTimeout(() => setNote(null), NOTE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [note]);

  const ride = findRide(rides, day, period);

  const userCoordinate = userLocation.coordinate;
  const userDistance = userCoordinate
    ? distanceMeters(userCoordinate, school.coordinate)
    : Infinity;
  const isInSchoolCity = userDistance <= SAME_CITY_METERS;
  const keepsUserInView = userDistance <= ROUTE_AREA_METERS;
  const city = (isInSchoolCity && userLocation.city) || school.city;

  const bottomOffset =
    insets.bottom + TAB_BAR_BOTTOM_GAP + TAB_BAR_HEIGHT + SHEET_GAP;

  // Frames the whole route between the compact header and sheet. The open
  // panels float over the map instead, so opening one never moves the camera.
  useEffect(() => {
    if (!isMapReady) return;

    if (!ride) {
      mapRef.current?.focusOn(
        isInSchoolCity && userCoordinate ? userCoordinate : school.coordinate,
      );
      return;
    }

    const points = [
      ...ride.path,
      ...ride.stops.map((stop) => stop.coordinate),
    ];
    if (keepsUserInView && userCoordinate) points.push(userCoordinate);

    mapRef.current?.fitTo(points, {
      top: headerHeight + FIT_PADDING,
      right: FIT_SIDE_PADDING,
      bottom: bottomOffset + sheetHeight + FIT_PADDING,
      left: FIT_SIDE_PADDING,
    });
    // Moves when the ride or the free space changes, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMapReady, ride?.id, headerHeight, sheetHeight, keepsUserInView]);

  const days: DayOption[] = week.map((date, index) => {
    const dayRide = findRide(rides, index as SchoolDay, period);
    return {
      date,
      isToday: isSameDate(date, new Date(now)),
      driver: dayRide
        ? {
            name: dayRide.driver.name,
            initial: dayRide.driver.initial,
            tone: dayRide.driver.tone,
          }
        : null,
    };
  });

  const periodTimes = {
    morning: findRide(rides, day, 'morning')?.departureTime,
    afternoon: findRide(rides, day, 'afternoon')?.departureTime,
  };

  const handleChangeDay = (next: SchoolDay) => {
    // Choosing a day is the panel's main job, so it closes right after.
    animateLayout();
    setDay(next);
    setSelectedStopId(null);
    setIsHeaderExpanded(false);
  };

  const toggleHeader = () => {
    animateLayout();
    setIsHeaderExpanded((current) => !current);
  };

  const toggleSheet = () => {
    animateLayout();
    setIsSheetExpanded((current) => !current);
  };

  const collapsePanels = () => {
    if (!isHeaderExpanded && !isSheetExpanded && !isSkinExpanded) return;
    animateLayout();
    setIsHeaderExpanded(false);
    setIsSheetExpanded(false);
    setIsSkinExpanded(false);
  };

  const handleChangeSkin = (nextSkin: MapSkin) => {
    setSkin(nextSkin);
    saveMapSkin(nextSkin);
    const skinNames: Record<MapSkin, string> = {
      mint: 'Temă: Mint (KiddoFlux)',
      clean: 'Temă: Curat (Minimal)',
      warm: 'Temă: Pastel Cald',
      standard: 'Temă: Standard OSM',
    };
    setNote(skinNames[nextSkin]);
  };

  const handleChangePeriod = (next: MapPeriod) => {
    setPeriod(next);
    setSelectedStopId(null);
  };

  const handleSelectStop = (stop: RouteStop) => {
    setSelectedStopId(stop.id);
    mapRef.current?.focusOn(stop.coordinate);
  };

  const handleLocate = () => {
    if (userCoordinate) {
      mapRef.current?.focusOn(userCoordinate);
    } else if (userLocation.isGranted) {
      setNote('Te căutăm pe hartă…');
    } else {
      setNote('Activează locația ca să te găsim pe hartă');
    }
  };

  const measure =
    (setHeight: (height: number) => void) => (event: LayoutChangeEvent) =>
      setHeight(Math.round(event.nativeEvent.layout.height));

  const driver = ride?.driver ?? null;
  const pickupStops =
    ride?.stops.filter((stop) => stop.kind === 'pickup') ?? [];
  const pickupParentIds = new Set(
    pickupStops.map((s) => s.id.replace(/^pickup-/, '')),
  );

  const visibleParents = ride
    ? parents.filter(
        (parent) =>
          pickupParentIds.has(parent.id) ||
          ride.children.some((c) =>
            parent.children.some((pc) => pc.id === c.id),
          ),
      )
    : parents;

  // Dotted: any matched family without a direct car stop walks to the driver's home.
  const walkLines: MapLineSpec[] = driver
    ? visibleParents
        .filter(
          (parent) =>
            parent.id !== driver.id && !pickupParentIds.has(parent.id),
        )
        .map((parent) => ({
          id: `walk-${parent.id}`,
          coordinates: [parent.home, driver.home],
          color: colors.steel,
          width: 3,
          isDotted: true,
        }))
    : [];
  const lines: MapLineSpec[] = ride
    ? [
        ...walkLines,
        // A white casing under the route keeps it readable over any street.
        {
          id: 'route-casing',
          coordinates: ride.path,
          color: colors.white,
          width: 9,
        },
        { id: 'route', coordinates: ride.path, color: colors.navy, width: 5 },
      ]
    : [];

  const schoolMarker: MapMarkerSpec = {
    id: 'school',
    coordinate: school.coordinate,
    accessibilityLabel: school.name,
    anchor: SCHOOL_MARKER_ANCHOR,
    zIndex: 2,
    markerType: 'school',
    label: school.shortName,
    element: <SchoolMarker label={school.shortName} />,
  };

  // Every pickup stop on the route gets a pin with its scheduled ETA.
  const pickupMarkers: MapMarkerSpec[] = pickupStops.map((stop, idx) => {
    const stopParentId = stop.id.replace(/^pickup-/, '');
    const stopParent =
      parents.find((p) => p.id === stopParentId) ?? driver ?? undefined;
    const isDriverHome = driver && stopParentId === driver.id;
    const markerInitial = stopParent?.initial ?? '?';
    const markerTone = stopParent?.tone ?? 'steel';

    return {
      id: idx === 0 && isDriverHome ? 'pickup' : stop.id,
      coordinate: stop.coordinate,
      accessibilityLabel: `Preluare la ${stop.time}, ${stop.label}, ${stop.address}`,
      anchor: PICKUP_MARKER_ANCHOR,
      zIndex: isDriverHome ? 4 : 3,
      markerType: 'pickup',
      initial: markerInitial,
      tone: markerTone,
      time: stop.time,
      element: (
        <PickupMarker
          initial={markerInitial}
          tone={markerTone}
          time={stop.time}
        />
      ),
      onPress: () => {
        animateLayout();
        setIsSheetExpanded(true);
        handleSelectStop(stop);
      },
    };
  });

  const homeMarkers: MapMarkerSpec[] = visibleParents
    .filter((parent) => !pickupParentIds.has(parent.id))
    .map((parent) => ({
      id: `home-${parent.id}`,
      coordinate: parent.home,
      accessibilityLabel: `Acasă la ${parent.firstName}`,
      markerType: 'home' as const,
      initial: parent.initial,
      tone: parent.tone,
      element: <HomeMarker initial={parent.initial} tone={parent.tone} />,
    }));

  return (
    <View className="flex-1 bg-mint">
      <MapCanvas
        ref={mapRef}
        initialCenter={defaultCenter}
        markers={[schoolMarker, ...homeMarkers, ...pickupMarkers]}
        lines={lines}
        showsUserLocation={userLocation.isGranted}
        userCoordinate={userCoordinate}
        skin={skin}
        onReady={() => setIsMapReady(true)}
        onPressMap={collapsePanels}
      />

      <MapHeader
        city={city}
        schoolName={school.name}
        schoolShortName={school.shortName}
        weekLabel={formatWeekLabel(week)}
        dayLabel={`${DAY_NAMES[day]} ${week[day].getDate()}`}
        days={days}
        day={day}
        period={period}
        periodTimes={periodTimes}
        isExpanded={isHeaderExpanded}
        onToggleExpanded={toggleHeader}
        onChangeDay={handleChangeDay}
        onChangePeriod={handleChangePeriod}
        onLocate={handleLocate}
        onLayout={isHeaderExpanded ? undefined : measure(setHeaderHeight)}
      />

      {/* Floating map skin/theme toggle */}
      {!isHeaderExpanded ? (
        <View
          pointerEvents="box-none"
          className="absolute right-4"
          style={{ top: (headerHeight || 80) + 12 }}
        >
          <SkinToggle
            value={skin}
            onChange={handleChangeSkin}
            isExpanded={isSkinExpanded}
            onToggleExpanded={() => {
              animateLayout();
              setIsSkinExpanded((prev) => !prev);
            }}
          />
        </View>
      ) : null}

      <View
        pointerEvents="box-none"
        className="absolute inset-x-0 gap-2"
        style={{ bottom: bottomOffset }}
      >
        {note ? (
          <View
            accessible
            accessibilityLiveRegion="polite"
            className="self-center rounded-full bg-ink px-4 py-2"
            style={shadows.dark}
          >
            <AppText numberOfLines={1} className="text-[13px] text-mint">
              {note}
            </AppText>
          </View>
        ) : null}

        {ride ? (
          <RideSheet
            ride={ride}
            dayLabel={DAY_NAMES[day]}
            destinationName={school.shortName}
            myChildrenIds={myChildrenIds}
            isExpanded={isSheetExpanded}
            onToggleExpanded={toggleSheet}
            selectedStopId={selectedStopId}
            onSelectStop={handleSelectStop}
            onCallDriver={() => onCallDriver(ride.driver)}
            onLayout={isSheetExpanded ? undefined : measure(setSheetHeight)}
          />
        ) : (
          <EmptyRidesCard onPlanRides={onPlanRides} />
        )}
      </View>
    </View>
  );
}
