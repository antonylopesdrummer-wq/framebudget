'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { bundle } = require('./standalone.js');

test('single-file edition embeds the licensed engine and starts after the markup', () => {
  const html = bundle();
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+stylesheet/);
  assert.match(html, /MIT License/);
  assert.match(html, /<style>/);
  assert.match(
    html,
    /id="rows"[\s\S]+<script>[\s\S]+globalThis.Framebudget[\s\S]+Framebudget.estimate/,
  );
});
