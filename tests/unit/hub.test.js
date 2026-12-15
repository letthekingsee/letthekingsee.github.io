// hub.json is how the app is named in his hub of apps: it carries the app's real name and a real line about it.
const test = require('node:test');
const assert = require('node:assert/strict');
const hub = require('../../hub.json');

test('the hub entry is named Let The King See, with a real line', () => {
  assert.equal(hub.name, 'Let The King See');
  assert.notEqual(hub.blurb, 'A small web app.');
  assert.ok(hub.blurb.length > 20, 'a line that says what it is');
  assert.doesNotMatch(JSON.stringify(hub), /"Runway"/);
});
