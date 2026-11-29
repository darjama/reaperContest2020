// What the public API gives away. The database is mocked.
const mockModels = {
  Entries: { find: jest.fn() },
  Votes: { find: jest.fn() },
  Contests: { findOne: jest.fn() },
  DlLogs: {},
};
jest.mock('mongoose', () => ({ model: (name) => mockModels[name] }));

const entries = require('./entriesController');
const results = require('./resultController');
const dlLogRoutes = require('./dlLogRoutes');

const PRIVATE = ['email', 'ipaddr', 'message', 'voter', 'time'];

const response = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.send = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

const contestIs = (contest) =>
  mockModels.Contests.findOne.mockImplementation((query, fields, done) =>
    done(null, contest)
  );

const askForResults = () => {
  const res = response();
  results.results({ params: { contestid: '202611' } }, res);
  return res;
};

beforeEach(() => {
  jest.resetAllMocks();
  mockModels.Entries.find.mockImplementation((q, fields, options, done) =>
    done(null, [])
  );
  mockModels.Votes.find.mockImplementation((q, fields, done) => done(null, []));
});

test('entries are limited to public fields', () => {
  entries.entries({ params: { contestid: '202611' } }, response());
  const fields = mockModels.Entries.find.mock.calls[0][1].split(' ');
  expect(fields).toEqual(expect.arrayContaining(['mixnum', 'contestant']));
  PRIVATE.forEach((name) => expect(fields).not.toContain(name));
});

test('published votes come without anything identifying the voter', () => {
  contestIs({ resultdate: new Date(Date.now() - 1000) });
  const res = askForResults();
  const fields = mockModels.Votes.find.mock.calls[0][1].split(' ');
  expect(fields).toEqual(
    expect.arrayContaining(['ratings', 'notes', 'first', '-_id'])
  );
  PRIVATE.forEach((name) => expect(fields).not.toContain(name));
  expect(res.json).toHaveBeenCalledWith([]);
});

test.each([
  ['the results date is still ahead', { resultdate: new Date(2999, 0, 1) }],
  ['there is no results date', {}],
  ['there is no such contest', null],
])('votes are withheld when %s', (reason, contest) => {
  contestIs(contest);
  const res = askForResults();
  expect(res.status).toHaveBeenCalledWith(403);
  expect(mockModels.Votes.find).not.toHaveBeenCalled();
});

test('the download log cannot be read', () => {
  const methods = [];
  const route = {
    get: () => (methods.push('get'), route),
    post: () => (methods.push('post'), route),
  };
  dlLogRoutes({ route: () => route });
  expect(methods).toEqual(['post']);
});
