import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { CURSE_MAX, INALTIME_SCAUN_AUTO_CM } from '../src/constants';
import { PROFILURI } from '../src/data/profiluri';
import {
  distantaHaversineMetri,
  ordoneazaOpririOptim,
  potrivesteCurseSaptamana,
} from '../src/matching';
import type { Disponibilitate, ProfilParinte } from '../src/types';

function gasesteProfil(id: string): ProfilParinte {
  const p = PROFILURI.find((x) => x.id === id);
  assert.ok(p, `Lipseste profilul ${id}`);
  return p;
}

describe('algoritmul de potrivire copii - parinti soferi', () => {
  const saptamanaTest = '2026-12-07';

  it('calculeaza corect distanta Haversine si ordonarea optima a opririlor', () => {
    const start = { lat: 45.7868, lng: 24.1445 };
    const scoala = { lat: 45.7926, lng: 24.1518 };

    assert.equal(Math.round(distantaHaversineMetri(start, start)), 0);
    const d = distantaHaversineMetri(start, scoala);
    assert.ok(d > 700 && d < 1000, `distanta asteptata ~860m, primit ${d}`);

    const opriri = [
      { id: 'departe', coordonate: { lat: 45.7915, lng: 24.1505 } },
      { id: 'aproape', coordonate: { lat: 45.7874, lng: 24.1456 } },
    ];
    const ordonate = ordoneazaOpririOptim(start, opriri, scoala);
    assert.equal(ordonate[0].id, 'aproape');
    assert.equal(ordonate[1].id, 'departe');
  });

  it('potriveste toate profilurile demo eligibile si respecta capacitatea si scaunele auto', () => {
    const rezultat = potrivesteCurseSaptamana({
      profiluri: PROFILURI,
      optiuni: { luneaSaptamanii: saptamanaTest },
    });

    assert.ok(rezultat.curse.length > 0);
    const byId = new Map(PROFILURI.map((p) => [p.id, p]));

    for (const cursa of rezultat.curse) {
      const sofer = byId.get(cursa.soferId)!;
      assert.ok(sofer.consimtamant.acordat, `Sofer fara consimtamant: ${sofer.id}`);
      assert.ok(
        sofer.zileDisponibile.includes(cursa.zi),
        `Soferul ${sofer.id} nu este disponibil in ziua ${cursa.zi}`,
      );
      assert.ok(
        cursa.copii.length <= cursa.locuriTotale,
        `Depasire locuri la ${cursa.id}`,
      );
      assert.ok(
        cursa.copii.length <= sofer.vehicul.numarLocuri - 1,
        `Depasire numarLocuri - 1 la ${cursa.id}`,
      );

      const copiiCuScaun = cursa.copii.filter((c) => c.necesitaScaunAuto).length;
      assert.ok(
        copiiCuScaun <= sofer.vehicul.locuriScaunCopii,
        `Soferul ${sofer.id} are ${sofer.vehicul.locuriScaunCopii} scaune dar duce ${copiiCuScaun} copii sub ${INALTIME_SCAUN_AUTO_CM} cm`,
      );

      assert.ok(cursa.oraPlecare < cursa.oraSosire, `Ore invalide la ${cursa.id}`);
    }
  });

  it('exclude parintii fara consimtamant cand necesitaConsimtamant=true', () => {
    const rezultat = potrivesteCurseSaptamana({
      profiluri: PROFILURI,
      optiuni: { luneaSaptamanii: saptamanaTest, necesitaConsimtamant: true },
    });

    const parintiFaraConsimtamant = new Set(['parinte-10', 'parinte-14']);
    for (const cursa of rezultat.curse) {
      assert.ok(!parintiFaraConsimtamant.has(cursa.soferId));
      for (const copil of cursa.copii) {
        assert.ok(!parintiFaraConsimtamant.has(copil.parinteId));
      }
    }

    const nealocatiIds = new Set(rezultat.nealocati.map((n) => n.parinteId));
    assert.ok(nealocatiIds.has('parinte-10'));
    assert.ok(nealocatiIds.has('parinte-14'));
  });

  it('potriveste soferul cu cei mai apropiati copii disponibili in limita capacitatii', () => {
    const sofer: ProfilParinte = {
      ...gasesteProfil('parinte-03'),
      vehicul: {
        ...gasesteProfil('parinte-03').vehicul,
        numarLocuri: 3, // max 2 copii in masina (1 propriu + 1 vecin)
        locuriScaunCopii: 0,
      },
      coordonate: { lat: 45.7850, lng: 24.1500 },
      zileDisponibile: ['luni'],
    };

    const aproape: ProfilParinte = {
      ...gasesteProfil('parinte-05'),
      coordonate: { lat: 45.7852, lng: 24.1502 }, // ~27m de sofer
      zileDisponibile: [],
    };
    const departe: ProfilParinte = {
      ...gasesteProfil('parinte-06'),
      coordonate: { lat: 45.7910, lng: 24.1600 }, // ~1km de sofer
      zileDisponibile: [],
    };

    const rezultat = potrivesteCurseSaptamana({
      profiluri: [sofer, departe, aproape],
      optiuni: {
        luneaSaptamanii: saptamanaTest,
        folosesteZileImplicite: true,
      },
    });

    const cursaLuniAM = rezultat.curse.find(
      (c) => c.zi === 'luni' && c.directie === 'spreScoala',
    );
    assert.ok(cursaLuniAM);
    const parintiAlocati = cursaLuniAM.copii.map((c) => c.parinteId);
    assert.ok(parintiAlocati.includes(sofer.id));
    assert.ok(parintiAlocati.includes(aproape.id), 'Trebuia ales copilul cel mai apropiat');
    assert.ok(!parintiAlocati.includes(departe.id));
  });

  it('nu aloca copii sub 135 cm unui sofer cu 0 scaune auto', () => {
    const soferFaraScaun: ProfilParinte = {
      ...gasesteProfil('parinte-05'), // Ford Focus, 0 scaune auto
      zileDisponibile: ['luni'],
    };
    const copilCuScaun = gasesteProfil('parinte-01'); // Luca, 128 cm

    const rezultat = potrivesteCurseSaptamana({
      profiluri: [
        soferFaraScaun,
        { ...copilCuScaun, zileDisponibile: [] },
      ],
      optiuni: { luneaSaptamanii: saptamanaTest },
    });

    const cursa = rezultat.curse.find(
      (c) => c.zi === 'luni' && c.directie === 'spreScoala',
    );
    assert.ok(cursa);
    assert.deepEqual(
      cursa.copii.map((c) => c.parinteId),
      ['parinte-05'],
    );
    assert.ok(
      rezultat.nealocati.some(
        (n) => n.parinteId === 'parinte-01' && n.zi === 'luni',
      ),
    );
  });

  it('respecta limita saptamanala de curse per parinte (max 5)', () => {
    const rezultat = potrivesteCurseSaptamana({
      profiluri: PROFILURI,
      optiuni: { luneaSaptamanii: saptamanaTest },
    });

    for (const [parinteId, nrCurse] of Object.entries(
      rezultat.metrici.incarcareSoferi,
    )) {
      assert.ok(
        nrCurse <= CURSE_MAX,
        `${parinteId} are ${nrCurse} curse, peste limita ${CURSE_MAX}`,
      );
    }
  });

  it('respecta disponibilitatile saptamanale publicate explicit', () => {
    const disp: Disponibilitate = {
      parinteId: 'parinte-01',
      saptamana: saptamanaTest,
      adresaAcasa: 'Str. Lalelelor 12',
      curse: [
        {
          data: '2026-12-08',
          zi: 'marți',
          directie: 'spreScoala',
          oraPlecare: '07:30',
          oraSosire: '07:55',
          locuriDisponibile: 2,
        },
      ],
      actualizatLa: null,
    };

    const rezultat = potrivesteCurseSaptamana({
      profiluri: PROFILURI.slice(0, 5),
      optiuni: {
        luneaSaptamanii: saptamanaTest,
        disponibilitati: [disp],
      },
    });

    const curseAna = rezultat.curse.filter((c) => c.soferId === 'parinte-01');
    assert.ok(curseAna.length <= 1);
    for (const c of curseAna) {
      assert.equal(c.zi, 'marți');
      assert.equal(c.directie, 'spreScoala');
      assert.ok(c.locuriTotale <= 2);
    }
  });

  it('este determinist: aceeasi intrare produce exact acelasi rezultat', () => {
    const r1 = potrivesteCurseSaptamana({
      profiluri: PROFILURI,
      optiuni: { luneaSaptamanii: saptamanaTest },
    });
    const r2 = potrivesteCurseSaptamana({
      profiluri: PROFILURI,
      optiuni: { luneaSaptamanii: saptamanaTest },
    });
    assert.deepEqual(r1, r2);
  });
});
