# Child Matching Algorithm (`potrivesteCurseSaptamana`)

## 1. Purpose

The **Child Matching Algorithm** assigns available driving parents to the **closest available children** for each school commute slot across a 5-day week (Monday–Friday, morning `spreScoala` and afternoon `spreCasa` — 10 slots total), while enforcing vehicle capacity, child-seat safety rules, parent availability, detour limits, and fair rotation across drivers.

---

## 2. Implementation Locations

| Layer | File | Role |
| --- | --- | --- |
| Backend Core | [backend/src/matching.ts](../backend/src/matching.ts) | Pure TypeScript matching engine, Haversine distance, 2-opt route ordering, metrics |
| Backend Demo Coordinates | [backend/src/data/coordonate.ts](../backend/src/data/coordonate.ts) | Sibiu demo coordinates for `parinte-01` … `parinte-15` |
| Backend CLI & Seed | [backend/scripts/runMatching.ts](../backend/scripts/runMatching.ts) | Runs weekly matching (`--dry-run` or Firestore read/write) |
| Backend Seed | [backend/scripts/seed.ts](../backend/scripts/seed.ts) | Seeds `parinti` + matched `curse` for current & next week |
| Backend Unit Tests | [backend/test/matching.test.ts](../backend/test/matching.test.ts) | Automated tests for constraints, distance matching, safety, and determinism |
| Mobile Engine | [mobile/src/utils/matching.ts](../mobile/src/utils/matching.ts) | Self-contained mobile copy for client-side fallback & route visualization |
| Mobile Integrations | [HomePage.tsx](../mobile/src/features/home/HomePage.tsx), [CalendarPage.tsx](../mobile/src/features/calendar/CalendarPage.tsx), [MapPage.tsx](../mobile/src/features/map/MapPage.tsx) | Displays matched rides, handles replacement alerts/takeovers, renders stops & routes |

---

## 3. Inputs & Parameters

### Inputs (`IntrarePotrivire`)

- `profiluri: ProfilParinte[]` — parent profiles containing:
  - `id`, `numeComplet`, `prenume`, `telefon`, `adresaAcasa`, optional `coordonate?: { lat, lng }`
  - `vehicul`: `numarLocuri` (total seats including driver), `locuriScaunCopii` (available child seats/boosters)
  - `copil` / `copii[]`: `prenume`, `inaltimeCm`, `clasa`, `necesitaScaunAuto` (`inaltimeCm < 135`)
  - `zileDisponibile`: standing weekdays the parent can drive
  - `consimtamant.acordat`: whether parental consent has been granted
- `optiuni?: OptiuniPotrivire` — optional configuration:

| Option | Default | Description |
| --- | --- | --- |
| `luneaSaptamanii` | Current week's Monday (`YYYY-MM-DD`) | Start date of the 5-day schedule |
| `coordonateScoala` | `{ lat: 45.7926, lng: 24.1518 }` | School gate coordinates (Sibiu demo school) |
| `maxCopiiPerMasina` | `4` (`MAX_COPII_IN_MASINA`) | Upper bound on children per car (also bounded by `numarLocuri - 1` and offered `locuriDisponibile`) |
| `curseMaximePerParinte` | `5` (`CURSE_MAX`) | Maximum weekly rides assigned to any single driving parent |
| `ocolMaxMinute` | `6` (`OCOL_MAX_MINUTE`) | Maximum detour time (minutes) compared to the driver's direct trip to school |
| `razaMaximaMetri` | `3500` (`RAZA_MAXIMA_POTRIVIRE_METRI`) | Maximum straight-line distance (meters) between a driver's home and a matched child's home |
| `vitezaMedieKmh` | `25` (`VITEZA_MEDIE_URBANA_KMH`) | Urban average speed used for offline travel-time estimation |
| `durataPreluareMin` | `1` (`DURATA_PRELUARE_MIN`) | Dwell time (minutes) per intermediate pickup/drop-off stop |
| `oraLimitaScoala` | `'07:55'` (`ORA_LIMITA_SCOALA`) | Target morning arrival time at the school gate |
| `oraPlecareDupaAmiaza` | `'14:30'` (`ORA_PLECARE_DUPA_AMIAZA`) | Target afternoon departure time from school |
| `necesitaConsimtamant` | `true` | Excludes parents without `consimtamant.acordat` |
| `gruparePeClasa` | `false` | When `true`, matches drivers only with children in the same `clasa` |
| `folosesteZileImplicite` | `true` | Falls back to `zileDisponibile` when a parent has no published weekly `Disponibilitate` |
| `disponibilitati` | `[]` | Explicit weekly availability documents (`parinti/{uid}/disponibilitati/{saptamana}`) |

---

## 4. Hard Constraints (Never Violated)

1. **Parental Consent:** When `necesitaConsimtamant` is `true`, parents with `consimtamant.acordat === false` are excluded from driving and riding, and their children are recorded in `nealocati` with reason `'Lipsă consimțământ părinte'`.
2. **Passenger Capacity:** A ride never carries more children than `min(maxCopiiPerMasina, vehicul.numarLocuri - 1, offeredSeats)`. The driver's own child(ren) are counted toward occupied seats.
3. **Child Seat Safety (`< 135 cm`):** Any child with `inaltimeCm < 135` (`necesitaScaunAuto = true`) requires a child seat/booster slot. The total number of such children in a ride never exceeds `vehicul.locuriScaunCopii`. Drivers with `locuriScaunCopii = 0` only transport children `>= 135 cm`.
4. **Driver Availability:** A parent is only eligible to drive in slots covered by their published `Disponibilitate.curse` (or `zileDisponibile` when `folosesteZileImplicite` is enabled and no weekly plan exists).
5. **Weekly Drive Cap:** No driver is assigned more than `curseMaximePerParinte` (default `5`) rides in a week.
6. **Proximity & Detour Guard:** A child is only matched to a driver if `distantaHaversineMetri(driver, child) <= razaMaximaMetri` and adding that stop keeps the estimated route detour within `ocolMaxMinute`.

---

## 5. Step-by-Step Algorithm

```
For each slot in (Mon..Fri) × (spreScoala, spreCasa):
  1. Collect eligible children and available candidate drivers for this slot.
  2. While unassigned children remain and unused candidate drivers exist:
     a. Sort remaining children with `necesitaScaunAuto = true` first (hardest constraint),
        then deterministically by child ID.
     b. Select a seed child and find all unused candidate drivers who can legally carry them.
     c. Rank eligible drivers by:
          (1) Lowest fairness load ratio: drivesAssigned / availableSlotsInWeek
          (2) Lowest total drivesAssigned so far
          (3) Shortest Haversine distance to the seed child
          (4) Deterministic tie-breaker: parent ID
     d. Assign the winning driver's own child(ren) first (if capacity allows).
     e. Greedily match the closest remaining unassigned children (by Haversine distance
        from the driver's home) that satisfy seat, child-seat, class, radius, and detour limits.
     f. Order intermediate family stops via Nearest-Neighbor + 2-opt local optimization.
     g. Compute travel times, detour minutes, stop ETAs (backward from 07:55 in the morning,
        forward from 14:30 in the afternoon), and emit a `CursaGrup`.
  3. Record any unplaced children in `nealocati` with an explicit reason.
```

### Distance & Time Estimation

- **Distance (`distantaHaversineMetri`):** Great-circle Haversine distance in meters using Earth radius $R = 6{,}371{,}000\text{ m}$.
- **Travel Time (`estimeazaMinuteCalatorie`):**
  $$\text{minutes} = \max\left(1,\ \text{round}\left(\frac{\text{distanceMeters} / 1000}{\text{vitezaMedieKmh}} \times 60\right)\right)$$
  (returns `0` for distances `<= 1 m`).
- **Route Optimization (`ordoneazaOpririOptim`):**
  1. Constructs an initial sequence from `start` through all pickup/drop-off homes to `end` by always visiting the nearest unvisited stop.
  2. Improves the sequence using **2-opt** segment reversals whenever total route length decreases by more than `0.5 m`.

---

## 6. Complexity

Let $S = 10$ be the number of weekly slots, $P$ the number of eligible parents, $C$ the number of eligible children, and $K \le \text{maxCopiiPerMasina}$ the maximum stops per car:

- **Time Complexity:** $\mathcal{O}(S \cdot (C \cdot P \log P + C^2))$ in the worst case per week. Because $K$ is small (at most 4 stops per car), 2-opt takes constant time per route ($\mathcal{O}(K^3)$ with $K \le 4$). For 15–50 families, execution finishes in a few milliseconds.
- **Space Complexity:** $\mathcal{O}(S \cdot C)$ for storing generated `CursaGrup` rides and stops.

---

## 7. Output Contract (`RezultatPotrivire`)

- `saptamana`: Monday date (`"YYYY-MM-DD"`)
- `curse`: `CursaGrup[]` — ready to write to Firestore `curse/{id}` or render in the mobile app (`HomePage`, `CalendarPage`, `MapPage`). Includes `opriri[]` (ordered stops with `oraEstimata`, `lat`, `lng`, `distantaMetri`, `copilIds`), `distantaTotalaMetri`, and `ocolMinute`.
- `nealocati`: `CopilNealocat[]` — unplaced children with slot info and reason.
- `metrici` (backend): `totalCurse`, `totalAlocariCopii`, `distantaMediePreluareMetri`, `ocolTotalMinute`, `incarcareSoferi`, `diferentaEchitateMaxima`, `nealocatiUnici`.
- `avertismente` (backend): human-readable warnings (e.g., parents excluded for missing consent).

---

## 8. Running & Testing

```bash
cd backend

# Run all unit tests (including matching algorithm tests)
npm test

# Typecheck backend
npm run typecheck

# Preview matching results offline on the 15 demo profiles
npm run match -- --dry-run

# Run matching against Firestore (requires serviceAccount.json or emulators)
npm run match
```
