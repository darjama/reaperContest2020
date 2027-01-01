/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import axios from 'axios';
import Results from './Results';

jest.mock('axios');

const details = {
  contestid: 202511,
  contestlabel: 'November 2025',
  songname: 'Sample Song',
  artist: 'Sample Artist',
  prefix: 'abc',
  rawuri: 'https://example.com/tracks.zip',
};
const entries = [
  { mixnum: 1, contestant: 'Ann' },
  { mixnum: 2, contestant: 'Bo' },
];
const votes = [{ ratings: { 1: 3, 2: 5 }, notes: { 2: 'great drums' } }];

const serve = (contest = details) =>
  axios.get.mockImplementation((url) => {
    if (url.startsWith('/api/resultsdata')) return Promise.resolve({ data: votes });
    if (url.startsWith('/api/entries')) return Promise.resolve({ data: entries });
    return Promise.resolve({ data: contest });
  });

const show = (props) =>
  render(
    <Provider store={createStore((state = { nowReducer: 0 }) => state)}>
      <Results {...props} />
    </Provider>
  );

const mixers = (container) =>
  Array.from(container.querySelectorAll('tbody tr')).map(
    (row) => row.children[3].textContent
  );

beforeAll(() => {
  // jsdom has no media playback
  window.HTMLMediaElement.prototype.pause = () => {};
  window.HTMLMediaElement.prototype.play = () => Promise.resolve();
});

beforeEach(() => jest.resetAllMocks());

test('shows the winner, standings and comments, and sorts', async () => {
  serve();
  const { container } = show();
  await screen.findByText('Standings');
  expect(container.querySelector('.rs-p1 .rs-who').textContent).toBe('Bo');
  expect(screen.getByText(/the 1 person who voted/)).toBeTruthy();
  expect(screen.getByText('great drums')).toBeTruthy();
  expect(mixers(container)).toEqual(['Bo', 'Ann']);
  fireEvent.click(screen.getByRole('button', { name: 'Mixer' }));
  expect(mixers(container)).toEqual(['Ann', 'Bo']);
});

test('the comments can be expanded and collapsed', async () => {
  serve();
  const { container } = show();
  await screen.findByText('Standings');
  const card = container.querySelector('.rs-comment-card');
  fireEvent.click(screen.getByRole('button', { name: 'Expand' }));
  expect(card.classList.contains('rs-expanded')).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: 'Collapse' }));
  expect(card.classList.contains('rs-expanded')).toBe(false);
});

test('the info button shows the columns narrow screens leave out', async () => {
  serve();
  const { container } = show();
  await screen.findByText('Standings');
  const info = screen.getByRole('button', { name: 'More info on mix 2' });
  fireEvent.click(info);
  const detail = container.querySelector('.rs-detail');
  expect(detail.textContent).toMatch(/Std dev.*Dynamic range.*Tracks/);
  fireEvent.click(info);
  expect(container.querySelector('.rs-detail')).toBeNull();
});

test('in the archive there are no congratulations', async () => {
  serve();
  show({ contestid: 202511 });
  await screen.findByText('November 2025 Contest Results');
  await screen.findByText('Standings');
  expect(screen.queryByText(/Congratulations/)).toBeNull();
  expect(axios.get).toHaveBeenCalledWith('/api/contests/11/2025');
});

test('says so when nothing has been published', async () => {
  serve(null);
  show();
  expect(
    await screen.findByText('There are no results to show yet.')
  ).toBeTruthy();
});
