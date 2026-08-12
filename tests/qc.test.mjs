import assert from 'node:assert/strict';
import test from 'node:test';

import {
  analyzePlate,
  coefficientOfVariation,
  mean,
  normalizeToControls,
  parsePlateCsv,
  resultsToCsv,
  sampleStandardDeviation,
  zPrime,
} from '../src/qc.js';

test('basic descriptive statistics are reproducible', () => {
  assert.equal(mean([100, 102]), 101);
  assert.ok(Math.abs(sampleStandardDeviation([100, 102]) - Math.sqrt(2)) < 1e-12);
  assert.ok(Math.abs(coefficientOfVariation([100, 102]) - 1.4002114478941536) < 1e-12);
});

test('Z-prime uses sample SD and absolute control separation', () => {
  const value = zPrime([100, 102], [10, 12]);
  assert.ok(Math.abs(value - 0.9057190958417937) < 1e-12);
});

test('normalization maps negative control mean to 0 and positive to 100', () => {
  assert.equal(normalizeToControls(11, 101, 11), 0);
  assert.equal(normalizeToControls(101, 101, 11), 100);
  assert.equal(normalizeToControls(56, 101, 11), 50);
});

test('CSV parsing accepts control aliases and quoted values', () => {
  const rows = parsePlateCsv([
    'well,role,value',
    'A01,"positive control",100',
    'A02,pos,102',
    'B01,negative,10',
    'B02,neg,12',
    'C01,sample,"56"',
  ].join('\n'));

  assert.deepEqual(rows[0], { well: 'A01', role: 'positive', value: 100 });
  assert.equal(rows[4].role, 'sample');
});

test('plate analysis calls only sample rows as hits', () => {
  const rows = parsePlateCsv([
    'well,role,value',
    'A01,positive,100',
    'A02,positive,102',
    'B01,negative,10',
    'B02,negative,12',
    'C01,sample,56',
    'C02,sample,80',
  ].join('\n'));

  const analysis = analyzePlate(rows, { hitThreshold: 60 });
  assert.equal(analysis.metrics.hitCount, 1);
  assert.equal(analysis.rows.find((row) => row.well === 'C01').hit, false);
  assert.equal(analysis.rows.find((row) => row.well === 'C02').hit, true);
  assert.match(resultsToCsv(analysis), /C02,sample,80,76\.666667,true/);
});

test('analysis fails closed without replicate controls', () => {
  assert.throws(
    () => analyzePlate([
      { well: 'A01', role: 'positive', value: 100 },
      { well: 'B01', role: 'negative', value: 10 },
    ]),
    /At least two positive and two negative/,
  );
});

