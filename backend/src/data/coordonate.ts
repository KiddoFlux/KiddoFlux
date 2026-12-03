import type { Coordonate } from '../types';

/**
 * Coordonate fictive in Sibiu pentru cele 15 profiluri demo, grupate in 3 zone
 * din jurul Scolii Gimnaziale Ion Luca Caragiale (45.7926, 24.1518).
 * Folosite de algoritmul de potrivire cand profilul nu are coordonate salvate in Firestore.
 */
export const COORDONATE_PARINTI_DEMO: Readonly<Record<string, Coordonate>> = {
  // Zona Vest (Parc Sub Arini)
  'parinte-01': { lat: 45.7868, lng: 24.1445 }, // Ana Popescu (Luca, 128 cm - scaun)
  'parinte-02': { lat: 45.7874, lng: 24.1456 }, // Ioana Pavel (Maria, 137 cm)
  'parinte-04': { lat: 45.7862, lng: 24.1462 }, // Elena Radu (Sofia, 124 cm - scaun)
  'parinte-11': { lat: 45.7879, lng: 24.1439 }, // Sorin Marinescu (Tudor, 135 cm; 0 scaune copii)
  'parinte-12': { lat: 45.7859, lng: 24.1449 }, // Monica Barbu (Irina, 133 cm - scaun)

  // Zona Sud-Est (Hipodrom)
  'parinte-03': { lat: 45.7845, lng: 24.1592 }, // Mihai Dumitru (Andrei, 142 cm; 7 locuri)
  'parinte-05': { lat: 45.7852, lng: 24.1581 }, // Dan Constantin (David, 138 cm; 0 scaune copii)
  'parinte-06': { lat: 45.7849, lng: 24.1605 }, // Cristina Munteanu (Teodora, 139 cm)
  'parinte-08': { lat: 45.7839, lng: 24.1586 }, // Alina Ionescu (Daria, 121 cm - scaun; 7 locuri)
  'parinte-15': { lat: 45.7856, lng: 24.1598 }, // Gabriel Neagu (Victor, 141 cm)

  // Zona Nord (Terezian)
  'parinte-07': { lat: 45.8012, lng: 24.1492 }, // Bogdan Stan (Matei, 144 cm)
  'parinte-09': { lat: 45.8005, lng: 24.1510 }, // Vlad Georgescu (Rares, 145 cm; 7 locuri)
  'parinte-10': { lat: 45.8009, lng: 24.1522 }, // Raluca Dinu (Ilinca, 136 cm; fara consimtamant)
  'parinte-13': { lat: 45.8018, lng: 24.1503 }, // Florin Toma (Stefan, 143 cm; 7 locuri)
  'parinte-14': { lat: 45.7998, lng: 24.1485 }, // Adriana Lupu (Sara, 117 cm; fara consimtamant)
};

export function rezolvaCoordonateParinte(
  parinteId: string,
  coordonateExplicite?: Coordonate,
  fallback: Coordonate = { lat: 45.7926, lng: 24.1518 },
): Coordonate {
  return coordonateExplicite ?? COORDONATE_PARINTI_DEMO[parinteId] ?? fallback;
}
