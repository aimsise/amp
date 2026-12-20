import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterReports, renderReportsTable } from '../src/reports.js';

const rows = [
  { id: 1, title: 'Q1 <draft>', owner: 'ana', total: 10 },
  { id: 2, title: 'Q2', owner: 'ben', total: 20 },
];

test('filters by owner', () => {
  assert.equal(filterReports(rows, { owner: 'ben' }).length, 1);
});

test('renders a header row and escapes cells', () => {
  const html = renderReportsTable(rows);
  assert.match(html, /<th>Title<\/th>/);
  assert.match(html, /Q1 &lt;draft&gt;/);
});
