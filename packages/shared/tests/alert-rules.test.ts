import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../..', import.meta.url));

interface AlertRule {
  name: string;
  query_condition: { sql: string };
  row_template: string;
  destinations: string[];
  tags: string[];
  enabled: boolean;
}

const rules: AlertRule[] = JSON.parse(readFileSync(join(root, 'alerts', 'openobserve-alerts.json'), 'utf8'));

// The host sends these for every container; the bot and the website do not log them.
const hostEvents = ['app.memory', 'app.memory_killed'];

function sourceOf(app: string) {
  return readdirSync(join(root, 'packages', app), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name) && !entry.name.includes('.test.'))
    .filter((entry) => !/node_modules|\.next|dist/.test(entry.parentPath))
    .map((entry) => readFileSync(join(entry.parentPath, entry.name), 'utf8'))
    .join('\n');
}

test('every alert is on, has its own name and goes to the Adhan email', () => {
  assert.equal(new Set(rules.map(({ name }) => name)).size, rules.length);
  for (const rule of rules) {
    assert.match(rule.name, /^adhan-/);
    assert.deepEqual(rule.destinations, ['adhan-email-alerts']);
    assert.deepEqual(rule.tags, ['adhan']);
    assert.equal(rule.enabled, true);
  }
});

test('every alert reads only events that the bot, the website or the host sends', () => {
  const source = sourceOf('bot') + sourceOf('web');
  for (const { name, query_condition } of rules) {
    const events = [...query_condition.sql.matchAll(/'([a-z]+\.[a-z_]+)'/g)].map((match) => match[1]);
    assert.ok(events.length > 0, name);
    for (const event of events) assert.ok(hostEvents.includes(event) || source.includes(`'${event}'`), `${name}: ${event}`);
  }
});

test('the emails have their own Adhan design, and every value they show is one the alert reads', () => {
  const email = readFileSync(join(root, 'alerts', 'adhan-alert-email.html'), 'utf8');
  assert.match(email, /Adhan <span/);
  assert.doesNotMatch(email, /A1X6/);
  for (const { name, row_template, query_condition } of rules) {
    for (const [, field] of row_template.matchAll(/\{(\w+)\}/g)) assert.match(query_condition.sql, new RegExp(`\\b${field}\\b`), `${name}: ${field}`);
  }
});

test('the memory alert covers the bot, the website and the database, and no other project', () => {
  const memory = rules.find(({ name }) => name === 'adhan-app-memory');
  assert.match(memory?.query_condition.sql ?? '', /app LIKE 'adhan-%' GROUP BY app HAVING avg\(memory_percent\) > 90 OR sum\(memory_kills\) > 0$/);
});
