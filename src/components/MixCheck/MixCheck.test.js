import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { MemoryRouter } from 'react-router-dom';
import MixCheck from './MixCheck';

const details = {
  startdate: '2026-11-01T00:00:00',
  duedate: '2026-11-15T23:59:00',
};

const renderAt = (now) =>
  renderToString(
    <Provider
      store={createStore((state) => state, {
        contestDetailReducer: details,
        nowReducer: new Date(now).getTime(),
      })}
    >
      <MemoryRouter>
        <MixCheck />
      </MemoryRouter>
    </Provider>
  );

test('invites a submission while submissions are open', () => {
  const html = renderAt('2026-11-10');
  expect(html).toContain('Add your project file');
  expect(html).toContain('Ready to submit?');
});

test.each(['2026-10-30', '2026-11-20'])(
  'has no invitation to submit on %s',
  (now) => {
    const html = renderAt(now);
    expect(html).toContain('not allowed');
    expect(html).not.toContain('Ready to submit?');
  }
);
