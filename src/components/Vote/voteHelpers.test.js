import { mixUri, moveItem, reshuffle, buildBallot } from './voteHelpers.js';

test('builds the address of a mix', () => {
  expect(mixUri('202611', 'abc', 7)).toBe(
    'https://flac.reamixed.com/202611/abc07.flac'
  );
});

test('moves a mix before or after another', () => {
  expect(moveItem([1, 2, 3, 4], 4, 1, false)).toEqual([4, 1, 2, 3]);
  expect(moveItem([1, 2, 3, 4], 1, 3, true)).toEqual([2, 3, 1, 4]);
  expect(moveItem([1, 2], 1, undefined, true)).toEqual([1, 2]);
});

test('shuffling always changes the order', () => {
  for (let i = 0; i < 50; i++) {
    const next = reshuffle([1, 2]);
    expect(next).toEqual([2, 1]);
  }
});

test('leaves a rating of the voter\'s own mix out of the ballot', () => {
  const ballot = buildBallot({
    ratings: { 1: 4, 2: 5, contestId: 202611 },
    notes: { 1: 'nice', 2: 'mine', contestId: '202611' },
    eligible: [1, 3],
    includeNotes: true,
    contestId: '202611',
  });
  expect(ballot.ratings).toEqual({ 1: 4, contestId: 202611 });
  expect(ballot.notes).toEqual({ 1: 'nice', 2: 'mine', contestId: '202611' });
});

test('sends no notes when they are not shared', () => {
  const ballot = buildBallot({
    ratings: { 1: 4 },
    notes: { 1: 'private' },
    eligible: [1],
    includeNotes: false,
    contestId: '202611',
  });
  expect(ballot.notes).toEqual({});
});
