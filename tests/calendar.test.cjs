const { test } = require('node:test');
const assert = require('node:assert/strict');
const calendar = require('../assets/js/club-calendar');

test('Brussels dates handle midnight and daylight saving independently of visitor timezone', () => {
  assert.equal(calendar.brusselsDate(new Date('2026-11-19T23:30:00Z')), '2026-11-20');
  assert.equal(calendar.brusselsDate(new Date('2026-08-15T22:30:00Z')), '2026-08-16');
  assert.equal(calendar.status('2026-11-20', new Date('2026-11-19T23:30:00Z')), 'Vandaag');
  assert.equal(calendar.status('2026-11-20', new Date('2026-11-20T23:30:00Z')), 'Afgelopen event');
});

test('third Friday remains correct across months, leap years and year boundaries', () => {
  for (const year of [2026, 2027, 2028]) {
    for (let month = 0; month < 12; month++) {
      const day = calendar.thirdFriday(year, month);
      assert.ok(day >= 15 && day <= 21);
      assert.equal(new Date(Date.UTC(year, month, day)).getUTCDay(), 5);
    }
  }
});

test('month rendering includes working day links, unique agenda IDs and only known events', () => {
  const now = new Date('2026-11-19T12:00:00Z');
  const november = calendar.renderMonth(2026, 10, now);
  assert.equal(november.title, 'November 2026');
  assert.match(november.board, /href="#agenda-2026-11-20-0"/);
  assert.match(november.agenda, /Taxi Service voor Rotary Royal/);
  assert.equal((november.agenda.match(/Opkomend event/g) || []).length, 2);
  const ids = [...november.agenda.matchAll(/ id="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  const september = calendar.renderMonth(2026, 8, now);
  assert.match(september.agenda, /href="rally.html"/);
  assert.doesNotMatch(september.agenda, /Opkomend event/);
  assert.equal(calendar.monthItems(2026, 11, now).length, 1);
});
