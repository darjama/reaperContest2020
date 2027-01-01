// Who gets an upload link. Storage and the database are mocked.
const mockSign = jest.fn();
const mockFile = jest.fn(() => ({ getSignedUrl: mockSign }));
const mockFindOne = jest.fn();

jest.mock('@google-cloud/storage', () => ({
  Storage: function () {
    return { bucket: () => ({ file: mockFile }) };
  },
}));
jest.mock('mongoose', () => ({
  model: () => ({ findOne: mockFindOne }),
}));

const { processUpload } = require('./receiveController');
const cors = require('./cors.json');

const ask = async (filename) => {
  const res = {};
  res.status = jest.fn(() => res);
  res.send = jest.fn(() => res);
  res.json = jest.fn(() => res);
  await processUpload({ query: { filename } }, res);
  return res;
};

const env = process.env.NODE_ENV;
beforeEach(() => {
  process.env.NODE_ENV = 'production';
  mockSign.mockReset().mockResolvedValue(['https://storage.example/signed']);
  mockFile.mockClear();
  mockFindOne.mockReset().mockResolvedValue({ contestid: 202611 });
});
afterAll(() => (process.env.NODE_ENV = env));

test('gives a size limited, no overwrite link while submissions are open', async () => {
  const res = await ask('1700000000000-My Mix (final).ZIP');
  expect(res.status).toHaveBeenCalledWith(200);
  expect(mockSign.mock.calls[0][0].extensionHeaders).toEqual({
    'x-goog-content-length-range': '0,110100480',
    'x-goog-if-generation-match': '0',
  });
  const { url, headers } = res.json.mock.calls[0][0];
  expect(url).toBe('https://storage.example/signed');
  // the bucket has to allow every header the browser is told to send
  Object.keys(headers).forEach((name) =>
    expect(cors[0].responseHeader).toContain(name)
  );
});

test.each([
  undefined,
  'mix.exe',
  'mix.zip.exe',
  '../mix.zip',
  'folder\\mix.zip',
  'mix\n.zip',
  '.zip',
  ['a.zip', 'b.zip'],
  'a'.repeat(200) + '.zip',
])('refuses the file name %j', async (filename) => {
  const res = await ask(filename);
  expect(res.status).toHaveBeenCalledWith(400);
  expect(mockSign).not.toHaveBeenCalled();
});

test('refuses when submissions are closed', async () => {
  mockFindOne.mockResolvedValue(null);
  const res = await ask('mix.zip');
  expect(res.status).toHaveBeenCalledWith(403);
  expect(mockSign).not.toHaveBeenCalled();
});

test('allows any time in development', async () => {
  process.env.NODE_ENV = 'development';
  mockFindOne.mockResolvedValue(null);
  expect((await ask('mix.zip')).status).toHaveBeenCalledWith(200);
});

test('reports an error instead of an empty link', async () => {
  mockSign.mockRejectedValue(new Error('no credentials'));
  jest.spyOn(console, 'log').mockImplementation(() => {});
  expect((await ask('mix.zip')).status).toHaveBeenCalledWith(500);
});
