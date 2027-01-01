import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { MemoryRouter } from 'react-router-dom';
import Submit from './Submit.js';

const details = {
  startdate: '2026-11-01T00:00:00',
  duedate: '2026-11-15T23:59:00',
  votestart: '2026-11-16T00:00:00',
};

function renderAt(now, contest = details, url = '/submit') {
  jest.useFakeTimers().setSystemTime(new Date(now));
  const store = createStore((state) => state, {
    contestDetailReducer: contest,
  });
  return renderToString(
    <Provider store={store}>
      <MemoryRouter initialEntries={[url]}>
        <Submit />
      </MemoryRouter>
    </Provider>
  );
}

afterEach(() => jest.useRealTimers());

test('shows the form, with submit disabled, while submissions are open', () => {
  const html = renderAt('2026-11-10');
  expect(html).toContain('Add your zip file');
  expect(html).toMatch(/<button type="submit"[^>]*disabled/);
});

test.each([
  ['2026-10-30', details, 'The contest hasn&#x27;t started yet'],
  ['2026-11-20', details, 'Submissions are closed'],
  ['2026-11-10', null, 'No contest right now'],
])('at %s shows why there is no form', (now, contest, title) => {
  const html = renderAt(now, contest);
  expect(html).toContain(title);
  expect(html).not.toContain('Add your zip file');
});

test('the test flag opens the form outside the submission window', () => {
  const html = renderAt('2026-11-20', details, '/submit?sh=test093');
  expect(html).toContain('Add your zip file');
});
