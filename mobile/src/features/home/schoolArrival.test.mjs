import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DURATA_OPRIRII_MS,
  PROGRES_PROXIMITATE_INITIAL,
  calculeazaVarstaLaData,
  copiiCursaCareNecesitaQr,
  evalueazaCitireLocatie,
  gasesteCoordonateScoala,
  necesitaQrPentruCopil,
} from './schoolArrival.ts';
import {
  COORDONATE_SCOALA_DEMO,
  SCOALA_DEMO,
} from '../../data/demoProfiluri.ts';

const scoala = { lat: 45.7768675, lng: 24.1416047 };
const laScoala = {
  ...scoala,
  acuratete: 5,
  viteza: 0,
};

test('age boundary is calculated on the trip date, including the 12th birthday', () => {
  assert.equal(calculeazaVarstaLaData('2014-12-10', '2026-12-09'), 11);
  assert.equal(calculeazaVarstaLaData('2014-12-10', '2026-12-10'), 12);
  assert.equal(necesitaQrPentruCopil('2014-12-10', '2026-12-10'), false);
  assert.equal(necesitaQrPentruCopil(undefined, '2026-12-10'), true);
});

test('arrival requirements are applied per child and use the school coordinates', () => {
  const cursa = {
    data: '2026-12-10',
    copii: [
      { id: 'copil-parinte-01', parinteId: 'parinte-01', prenume: 'Copil 1' },
      { id: 'copil-parinte-02', parinteId: 'parinte-02', prenume: 'Copil 2' },
      { id: 'copil-parinte-03', parinteId: 'parinte-03', prenume: 'Copil 3' },
    ],
  };
  const profiluri = [
    {
      id: 'parinte-01',
      copil: { prenume: 'Copil 1', dataNasterii: '2014-12-11' },
    },
    {
      id: 'parinte-02',
      copil: { prenume: 'Copil 2', dataNasterii: '2014-12-10' },
    },
    {
      id: 'parinte-03',
      copil: { prenume: 'Copil 3' },
    },
  ];

  assert.deepEqual(
    copiiCursaCareNecesitaQr(cursa, profiluri).map((copil) => copil.id),
    ['copil-parinte-01', 'copil-parinte-03'],
  );
  assert.deepEqual(
    gasesteCoordonateScoala(SCOALA_DEMO),
    COORDONATE_SCOALA_DEMO,
  );
});

test('arrival needs ten continuous seconds of an accurate stationary reading', () => {
  let current = evalueazaCitireLocatie(
    PROGRES_PROXIMITATE_INITIAL,
    laScoala,
    scoala,
    0,
  );
  for (let second = 1; second <= 10; second += 1) {
    current = evalueazaCitireLocatie(
      current.progres,
      laScoala,
      scoala,
      second * 1_000,
    );
    if (second < 10) assert.equal(current.stare, 'numaratoare');
  }
  assert.equal(current.stare, 'validata');
});

test('the measured location must remain inside the 50 m school radius', () => {
  const inside = evalueazaCitireLocatie(
    PROGRES_PROXIMITATE_INITIAL,
    { ...laScoala, lat: scoala.lat + 49 / 111_195 },
    scoala,
    0,
  );
  const outside = evalueazaCitireLocatie(
    PROGRES_PROXIMITATE_INITIAL,
    { ...laScoala, lat: scoala.lat + 51 / 111_195 },
    scoala,
    0,
  );

  assert.equal(inside.stare, 'numaratoare');
  assert.equal(outside.stare, 'in afara');
});

test('leaving the radius, moving, poor accuracy, or a long sample gap resets the stop', () => {
  const started = evalueazaCitireLocatie(
    PROGRES_PROXIMITATE_INITIAL,
    laScoala,
    scoala,
    0,
  ).progres;
  const outside = evalueazaCitireLocatie(
    started,
    { ...laScoala, lat: scoala.lat + 0.001 },
    scoala,
    1_000,
  );
  assert.equal(outside.stare, 'in afara');
  assert.equal(outside.progres.inceputLa, null);

  const moving = evalueazaCitireLocatie(
    started,
    { ...laScoala, viteza: 2 },
    scoala,
    1_000,
  );
  assert.equal(moving.stare, 'in miscare');

  const inaccurate = evalueazaCitireLocatie(
    started,
    { ...laScoala, acuratete: 60 },
    scoala,
    1_000,
  );
  assert.equal(inaccurate.stare, 'precizie slaba');

  const gap = evalueazaCitireLocatie(started, laScoala, scoala, 4_000);
  assert.equal(gap.progres.inceputLa, 4_000);

  const drift = evalueazaCitireLocatie(
    started,
    { ...laScoala, lat: scoala.lat + 20 / 111_195 },
    scoala,
    1_000,
  );
  assert.equal(drift.progres.inceputLa, 1_000);
});
