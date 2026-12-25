import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import * as ts from 'typescript';

// Run as a viewer far from Taiwan, in a zone with daylight saving.
// Nothing below may depend on the viewer's own time zone.
process.env.TZ = 'America/Los_Angeles';

// Exercise the actual pure TypeScript module without adding a test dependency.
async function loadModule(path) {
  const source = await readFile(new URL(path, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
}

const { formatDate, formatDateTime, isTaipeiMidnight, startOfTaipeiDay } = await loadModule('../src/lib/taipei-time.ts');
const DAY_MS = 86_400_000;

test('date-only values show the Taipei date with no time', () => {
  assert.equal(formatDateTime('2026-11-01T00:00:00+08:00', 'en'), 'Nov 1, 2026');
  assert.equal(formatDateTime('2026-11-01T00:00:00+08:00', 'zh-TW'), '2026/11/1');
  // The same instant written with another offset is still Taipei midnight.
  assert.equal(formatDateTime('2026-10-31T16:00:00Z', 'en'), 'Nov 1, 2026');
});

test('timed values show Taipei time', () => {
  assert.equal(formatDateTime('2026-10-16T14:47:00+08:00', 'en'), 'Oct 16, 2026 14:47');
  assert.equal(formatDateTime('2026-10-16T14:47:00+08:00', 'zh-TW'), '2026/10/16 14:47');
  assert.equal(formatDateTime('2026-01-08T00:20:00+08:00', 'en'), 'Jan 8, 2026 00:20');
  assert.equal(formatDateTime(new Date('2026-10-16T06:47:00Z'), 'en'), 'Oct 16, 2026 14:47');
});

test('formatDate gives the Taipei calendar day', () => {
  assert.equal(formatDate('2026-12-31T16:30:00Z', 'en'), 'Jan 1, 2027');
  assert.equal(formatDate('2026-12-31T15:59:00Z', 'en'), 'Dec 31, 2026');
  assert.equal(formatDate(new Date('2026-12-31T16:30:00Z'), 'zh-TW'), '2027/1/1');
});

test('invalid dates keep the text toLocaleString used to give', () => {
  assert.equal(formatDate('not a date', 'en'), 'Invalid Date');
  assert.equal(formatDateTime('not a date', 'en'), 'Invalid Date Invalid Date');
});

test('midnight is tested in Taipei time and ignores seconds', () => {
  assert.equal(isTaipeiMidnight(Date.parse('2026-11-01T00:00:00+08:00')), true);
  assert.equal(isTaipeiMidnight(Date.parse('2026-11-01T00:00:59+08:00')), true);
  assert.equal(isTaipeiMidnight(Date.parse('2026-11-01T00:01:00+08:00')), false);
  assert.equal(isTaipeiMidnight(Date.parse('2026-10-31T23:59:00+08:00')), false);
  // Midnight for this test's own zone is not midnight in Taipei.
  assert.equal(isTaipeiMidnight(new Date(2026, 10, 1).getTime()), false);
});

test('days start at Taipei midnight', () => {
  const midnight = Date.parse('2026-03-08T00:00:00+08:00');
  assert.equal(startOfTaipeiDay(midnight), midnight);
  assert.equal(startOfTaipeiDay(Date.parse('2026-03-08T23:59:59+08:00')), midnight);
  assert.equal(startOfTaipeiDay(Date.parse('2026-03-07T23:59:59+08:00')), midnight - DAY_MS);
  assert.equal(startOfTaipeiDay(Date.parse('2026-03-08T10:00:00Z')), midnight);
});

test('weekly steps from a Taipei midnight stay on Taipei midnight all year', () => {
  const start = startOfTaipeiDay(Date.parse('2025-12-24T16:00:00Z'));
  for (let week = 0; week < 53; week++) {
    const bucketStart = start + week * 7 * DAY_MS;
    assert.equal(isTaipeiMidnight(bucketStart), true);
    assert.doesNotMatch(formatDateTime(new Date(bucketStart), 'en'), /\d\d:\d\d$/);
  }
});
