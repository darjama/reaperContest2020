import { summarize, podium, sortMixes } from './resultsData.js';

const entries = [
  { mixnum: 0, contestant: 'Unnumbered' },
  { mixnum: 1, contestant: 'Ann', dynamicRange: { $numberDecimal: '9' } },
  { mixnum: 2, contestant: 'bo' },
  { mixnum: 3, contestant: 'Cy', trackCount: 0 },
];

const votes = [
  {
    ratings: { 1: 4, 2: 5, 9: 3, contestId: 202611 },
    notes: { 1: 'nice', 3: '  ', contestId: '202611' },
  },
  { ratings: { 1: 5, 2: 4, 3: 2, contestId: 202611 } },
];

test('averages ratings and ties equal mixes', () => {
  const result = summarize(entries, votes);
  expect(result.mixes.map((m) => [m.mixnum, m.average, m.place])).toEqual([
    [1, 4.5, 1],
    [2, 4.5, 1],
    [3, 2, 3],
  ]);
  expect(result.mixes.map((m) => m.deviation)).toEqual([0.5, 0.5, null]);
  expect(result.hasRatings).toBe(true);
  expect(result.hasPoints).toBe(false);
  expect(result.voteCount).toBe(2);
  expect(result.mixes[0].dynamicRange).toBe(9);
  expect(result.mixes[2].trackCount).toBeNull();
  expect(podium(result).map((g) => [g.place, g.mixes.length])).toEqual([
    [1, 2],
    [3, 1],
  ]);
});

test('keeps only real comments and summarizes each voter', () => {
  const result = summarize(entries, votes);
  expect(result.comments).toEqual([{ mixnum: 1, voter: 1, comment: 'nice' }]);
  expect(result.voters[1]).toMatchObject({ voter: 2, low: 2, high: 5 });
});

test('scores older contests by points', () => {
  const result = summarize(entries, [
    { first: 2, second: 1, third: 3 },
    { first: 2, second: 3, third: 1 },
  ]);
  expect(result.mixes.map((m) => [m.mixnum, m.total])).toEqual([
    [2, 6],
    [1, 3],
    [3, 3],
  ]);
  expect(result.hasRatings).toBe(false);
  expect(result.hasPoints).toBe(true);
});

test('has no podium without votes', () => {
  expect(podium(summarize(entries, []))).toEqual([]);
});

test('sorts by name without regard to case, blanks last', () => {
  const { mixes } = summarize(entries, votes);
  expect(sortMixes(mixes, 'contestant', 1).map((m) => m.mixnum)).toEqual([
    1, 2, 3,
  ]);
  expect(sortMixes(mixes, 'dynamicRange', -1)[0].mixnum).toBe(1);
  expect(sortMixes(mixes, 'dynamicRange', 1)[0].mixnum).toBe(1);
});
