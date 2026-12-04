import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compare, countColourLiterals, listColourLiterals, tightenBaseline } from './colour-literals.mjs';

test('counts hex and colour functions', () => {
  assert.equal(countColourLiterals('a{color:#6E3DDD;border:1px solid #fff;background:rgba(0, 0, 0, .2)}'), 3);
  assert.equal(countColourLiterals('box-shadow: 0 0 0 2px #6e3ddd80; color: hsl(260 70% 55%)'), 2);
});

test('ignores things that only look like hex', () => {
  assert.equal(countColourLiterals('<a href="#overview">'), 0);
  assert.equal(countColourLiterals('&#123; id="a#bad" #12345 #1234567'), 0);
  assert.equal(countColourLiterals('color: var(--ms-sys-primary); rgb(var(--x))'), 0);
});

test('lists literals with line numbers', () => {
  assert.deepEqual(listColourLiterals('a{}\nb{color:#000}\n'), [{ line: 2, value: '#000' }]);
});

test('compare flags growth and new files', () => {
  const { grew, shrank } = compare({ 'a.css': 3, 'new.css': 1, 'b.css': 1 }, { 'a.css': 2, 'b.css': 4, 'gone.css': 5 });
  assert.deepEqual(grew.map((g) => g.file), ['a.css', 'new.css']);
  assert.deepEqual(shrank.map((s) => s.file).sort(), ['b.css', 'gone.css']);
});

test('baseline only ever goes down', () => {
  assert.deepEqual(tightenBaseline({ 'a.css': 9, 'b.css': 1 }, { 'a.css': 5, 'b.css': 4, 'c.css': 2 }), { 'a.css': 5, 'b.css': 1 });
});
