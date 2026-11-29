import projectChecks, { verdict } from './projectChecks';

const project = (...lines) =>
  ['<REAPER_PROJECT 0.1', ...lines, '>'].join('\r\n');

const states = (rows) =>
  Object.fromEntries(rows.map((r) => [r.id, r.state]));

test('passes a project that only uses the original tracks', () => {
  const rows = projectChecks(project('FILE "Media\\Kick.wav"'), ['kick.wav']);
  expect(verdict(rows)[0]).toBe('ok');
});

test('flags third-party plugins and added audio for removal', () => {
  const rows = projectChecks(
    project(
      '<TRACK',
      '<VST "VST: Example Comp" examplecomp.dll 0 ""',
      '>',
      'FILE "sample.wav"',
      '>'
    ),
    ['kick.wav']
  );
  expect(states(rows)).toMatchObject({ plugins: 'fail', samples: 'fail' });
  expect(rows[0].items).toEqual(['VST: Example Comp on track 1']);
  expect(rows[1].items).toEqual(['sample.wav']);
  expect(verdict(rows)[0]).toBe('fail');
});

test('reminds about custom JSFX', () => {
  const rows = projectChecks(project('<JS me/mycomp ""', '>'), ['kick.wav']);
  expect(states(rows).jsfx).toBe('warn');
  expect(verdict(rows)[0]).toBe('warn');
});

test("doesn't call every file added when the file list is missing", () => {
  const rows = projectChecks(project('FILE "kick.wav"'), []);
  expect(states(rows).samples).toBe('warn');
  expect(rows[1].items).toEqual([]);
});
