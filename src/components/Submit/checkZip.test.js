import { zipSync, strToU8 } from 'fflate';
import checkZip from './checkZip';

const originals = ['kick.wav', 'Lead Vox.wav'];

// builds a ReaVerb whose settings name an impulse file
const reaverb = (path) => [
  '<VST "VST: ReaVerb (Cockos)" reaverb.dll 0 "" 1919252066<5653> ""',
  Buffer.from(`\0\0${path}\0\0`).toString('base64'),
  '>',
];

const project = ({ fx = [], audio = 'C:\\song\\kick.wav', eol = '\r\n' } = {}) =>
  [
    '<REAPER_PROJECT 0.1 "7.0"',
    '<TRACK',
    '<FXCHAIN',
    '<VST "VST: ReaEQ (Cockos)" reaeq.vst.dylib 0 "" 1919247729<5653> ""',
    '>',
    '<JS analysis/loudness_meter ""',
    '>',
    ...fx,
    '>',
    '<ITEM',
    '<SOURCE WAVE',
    `FILE "${audio}"`,
    '>',
    '>',
    '>',
    '>',
  ].join(eol);

// big enough to count as a mix rather than an impulse response
const mix = new Uint8Array(10 * 1024 * 1024 + 1);

const zip = (files) =>
  zipSync(
    Object.fromEntries(
      Object.entries(files).map(([name, content]) => [
        name,
        typeof content === 'string' ? strToU8(content) : content,
      ])
    ),
    { level: 1 }
  );

const good = { 'mix/song.rpp': project(), 'mix/my-mix.flac': mix };
const failures = (files, contestFiles = originals) =>
  checkZip(zip(files), contestFiles)
    .filter((check) => !check.ok)
    .map((check) => check.id);

test.each(['\r\n', '\n'])('a complete entry passes with %j endings', (eol) => {
  const fx = [...reaverb('/irs/plate.wav'), '<JS "me/My Comp" ""', '>'];
  const files = {
    'song.rpp': project({ fx, eol }),
    'my-mix.flac': mix,
    'plate.wav': '',
    'effects/My Comp.jsfx': '',
    '__MACOSX/._song.rpp': 'junk',
  };
  expect(failures(files)).toEqual([]);
});

test('stops after the first check when there is no project', () => {
  expect(failures({ 'my-mix.flac': mix })).toEqual(['project']);
});

test.each([
  '<VST "VST3: Pro-Q 3 (FabFilter)" "FabFilter Pro-Q 3.vst3" 0 "" 1<5653> ""',
  '<AU "AU: AUDelay (Apple)" "Apple: AUDelay" "" 1',
  '<CLAP "CLAP: Surge XT" org.surge.xt ""',
])('blocks third-party plugin %s', (line) => {
  const files = { ...good, 'mix/song.rpp': project({ fx: [line, '>'] }) };
  expect(failures(files)).toEqual(['plugins']);
});

test('blocks missing JSFX, impulses and FLAC', () => {
  const fx = [...reaverb('D:\\irs\\plate.wav'), '<JS me/comp ""', '>'];
  expect(failures({ 'song.rpp': project({ fx }) })).toEqual([
    'jsfx',
    'impulses',
    'flac',
  ]);
});

test('a small FLAC is an impulse response, not the mix', () => {
  const files = { 'song.rpp': project(), 'plate.flac': 'impulse' };
  expect(failures(files)).toEqual(['flac']);
});

test('blocks original media in the zip and added samples', () => {
  const files = {
    'song.rpp': project({ audio: 'samples/snare-sample.wav' }),
    'my-mix.flac': mix,
    'Media/lead vox.wav': '',
  };
  expect(failures(files)).toEqual(['samples', 'media']);
});

test('does not block on media when there is no contest file list', () => {
  const files = { ...good, 'mix/kick.wav': '' };
  expect(failures(files, [])).toEqual([]);
});

test('throws on a file that is not a zip', () => {
  expect(() => checkZip(strToU8('not a zip'))).toThrow();
});
