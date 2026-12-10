import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INTEGRATION_STATUSES,
  PROVIDER_IDS,
  RIDE_CATEGORIES,
} from '../src/enums.ts';

test('shared domain constants include expected Indian mobility categories and providers', () => {
  assert.deepEqual(RIDE_CATEGORIES, ['bike', 'auto', 'mini', 'sedan', 'suv']);
  assert.deepEqual(PROVIDER_IDS, ['uber', 'ola', 'rapido']);
  assert.deepEqual(INTEGRATION_STATUSES, [
    'LIVE_API',
    'LINK_ONLY',
    'UNAVAILABLE',
    'MOCK',
  ]);
});
