import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { MemoryRouter } from 'react-router-dom';
import GetStarted from './GetStarted.js';

function renderPage(details) {
  const store = createStore((state) => state, {
    contestDetailReducer: details,
  });
  return renderToString(
    <Provider store={store}>
      <MemoryRouter>
        <GetStarted />
      </MemoryRouter>
    </Provider>
  );
}

const tracksButton = (html) =>
  html.match(/<button[^>]*>Get the Tracks<\/button>/)[0];

test('has a section for each jump link', () => {
  const html = renderPage({});
  for (const id of ['setup', 'participate', 'vote', 'rules']) {
    expect(html).toContain(`id="${id}"`);
  }
});

test('tracks can be downloaded when the contest has files', () => {
  expect(tracksButton(renderPage({ rawuri: '/tracks.zip' }))).not.toContain(
    'disabled'
  );
});

test.each([{}, null])('tracks button is disabled when details is %p', (d) => {
  expect(tracksButton(renderPage(d))).toContain('disabled');
});
