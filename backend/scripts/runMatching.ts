/**
 * Ruleaza algoritmul de potrivire a copiilor cu parintii soferi pentru o saptamana.
 *
 * Mod offline/preview (pe datele demo locale, fara Firestore):
 *   npm run match -- --dry-run
 *
 * Mod Firestore (citeste `parinti` + subcolectia `disponibilitati` si scrie in `curse`):
 *   GOOGLE_APPLICATION_CREDENTIALS=./serviceAccount.json npm run match
 */
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { existsSync, readFileSync } from 'node:fs';

import {
  COLECTIE_CURSE,
  COLECTIE_PARINTI,
  SUBCOLECTIE_DISPONIBILITATI,
} from '../src/constants';
import { PROFILURI } from '../src/data/profiluri';
import { luneaSaptamaniiIso, potrivesteCurseSaptamana } from '../src/matching';
import type { Disponibilitate, ProfilParinte } from '../src/types';

const PROJECT_ID =
  process.env.GCLOUD_PROJECT ?? process.env.FIREBASE_PROJECT_ID ?? 'kiddoflux2026';
const esteDryRun = process.argv.includes('--dry-run');
const saptamanaArg = process.argv.find((arg) => /^\d{4}-\d{2}-\d{2}$/.test(arg));

function initializeazaApp() {
  if (getApps().length > 0) return;
  const folosesteEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
  let cale = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!folosesteEmulator && !cale) {
    if (existsSync('./serviceAccount.json')) cale = './serviceAccount.json';
    else if (existsSync('serviceAccount.json')) cale = 'serviceAccount.json';
  }
  if (!folosesteEmulator && cale) {
    initializeApp({
      credential: cert(JSON.parse(readFileSync(cale, 'utf8'))),
      projectId: PROJECT_ID,
    });
  } else {
    initializeApp({ projectId: PROJECT_ID });
  }
}

async function main() {
  const lunea = saptamanaArg ?? luneaSaptamaniiIso();
  let profiluri: ProfilParinte[] = PROFILURI;
  const disponibilitati: Disponibilitate[] = [];

  if (!esteDryRun) {
    initializeazaApp();
    const db = getFirestore();
    const snap = await db.collection(COLECTIE_PARINTI).get();
    if (!snap.empty) {
      profiluri = snap.docs.map((d) => d.data() as ProfilParinte);
      for (const p of profiluri) {
        const dispDoc = await db
          .collection(COLECTIE_PARINTI)
          .doc(p.id)
          .collection(SUBCOLECTIE_DISPONIBILITATI)
          .doc(lunea)
          .get();
        if (dispDoc.exists) {
          disponibilitati.push(dispDoc.data() as Disponibilitate);
        }
      }
    }

    const rezultat = potrivesteCurseSaptamana({
      profiluri,
      optiuni: { luneaSaptamanii: lunea, disponibilitati },
    });

    for (const cursa of rezultat.curse) {
      await db.collection(COLECTIE_CURSE).doc(cursa.id).set(cursa);
    }

    console.log(
      `Potrivire finalizata pentru saptamana ${rezultat.saptamana}: ${rezultat.curse.length} curse salvate in Firestore.`,
    );
    console.log(JSON.stringify(rezultat.metrici, null, 2));
    return;
  }

  const rezultat = potrivesteCurseSaptamana({
    profiluri,
    optiuni: { luneaSaptamanii: lunea },
  });

  console.log(`Dry-run potrivire pentru saptamana ${rezultat.saptamana}`);
  console.log('Metrici:', JSON.stringify(rezultat.metrici, null, 2));
  if (rezultat.avertismente.length > 0) {
    console.log('Avertismente:', rezultat.avertismente);
  }
  console.log(`Total curse generate: ${rezultat.curse.length}`);
  console.log(
    'Primele 3 curse:',
    JSON.stringify(rezultat.curse.slice(0, 3), null, 2),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
