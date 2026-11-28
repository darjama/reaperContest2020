import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { MemoryRouter } from 'react-router-dom';
import Vote from './Vote.js';

const details = {
  contestid: 202611,
  prefix: 'abc',
  votestart: '2026-11-16T00:00:00',
  voteend: '2026-11-23T23:59:00',
  resultdate: '2026-11-27T00:00:00',
  markers: [
    { name: 'Intro', time: 0 },
    { name: 'End', time: 200 },
  ],
};

const entries = [{ _id: 'a', mixnum: 1, contestant: 'Sample Mixer' }];

function renderAt(now, contest = details, url = '/vote') {
  const store = createStore((state) => state, {
    contestDetailReducer: contest,
    entriesDetailReducer: entries,
    nowReducer: new Date(now).getTime(),
    voteReducer: {},
    noteReducer: {},
  });
  return renderToString(
    <Provider store={store}>
      <MemoryRouter initialEntries={[url]}>
        <Vote />
      </MemoryRouter>
    </Provider>
  );
}

test('locks the player and voting until the voter says who they are', () => {
  const html = renderAt('2026-11-18');
  expect(html).toContain('Did you submit a mix?');
  expect(html).toMatch(/aria-label="Play mix 1" disabled/);
  expect(html).toMatch(/aria-label="Play" disabled/);
  expect(html).toMatch(/type="range"[^>]*disabled[^>]*aria-label="Rating/);
  expect(html).toMatch(/<button type="submit"[^>]*disabled/);
});

test.each([
  ['2026-11-10', details, 'Voting hasn&#x27;t started yet'],
  ['2026-11-25', details, 'Results are announced on'],
  ['2026-11-28', details, 'See the Results'],
  ['2026-11-18', null, 'No contest right now'],
])('at %s shows why there is no ballot', (now, contest, text) => {
  const html = renderAt(now, contest);
  expect(html).toContain(text);
  expect(html).not.toContain('Did you submit a mix?');
});

test('the test flag opens voting outside the voting window', () => {
  const html = renderAt('2026-11-10', details, '/vote?sh=test093');
  expect(html).toContain('Did you submit a mix?');
});
