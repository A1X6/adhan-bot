import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_ADHAN_URLS } from '../constants.ts';
import { placeSchema, readRecordings, serverSettingsSchema } from '../settings.ts';

const place = { city: ' Cairo ', country: 'Egypt', timezone: 'Africa/Cairo', method: 5 };

describe('settings', () => {
  it('accept a real place and refuse a made-up timezone or method', () => {
    assert.equal(placeSchema.parse(place).city, 'Cairo');
    assert.equal(placeSchema.safeParse({ ...place, timezone: 'Africa/Nowhere' }).success, false);
    assert.equal(placeSchema.safeParse({ ...place, method: 99 }).success, false);
    assert.equal(placeSchema.safeParse({ ...place, city: ' ' }).success, false);
  });

  it('never take a recording from a web address of someone else', () => {
    const recordings = { Fajr: 'http://database:5432/' };
    assert.equal(serverSettingsSchema.safeParse({ ...place, alertChannelId: null, recordings }).success, false);
    assert.equal(readRecordings(recordings).Fajr, DEFAULT_ADHAN_URLS.Fajr);
    assert.deepEqual(readRecordings(null), DEFAULT_ADHAN_URLS);
  });

  it('refuse a channel that is no Discord id', () => {
    assert.equal(serverSettingsSchema.safeParse({ ...place, alertChannelId: '../42', recordings: {} }).success, false);
  });
});
