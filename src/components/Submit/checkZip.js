// Checks a submission zip in the browser, before anything is uploaded.
import { unzipSync, strFromU8 } from 'fflate';
import analyzeProject, {
  baseName,
  isProject,
} from '../MixCheck/analyzeProject';

// a mix is longer than this; smaller FLAC files are impulse responses
const MIN_MIX_BYTES = 10 * 1024 * 1024;

// macOS adds hidden copies of every file to its zips
const isRealFile = (path) =>
  !path.endsWith('/') &&
  !path.startsWith('__MACOSX/') &&
  !baseName(path).startsWith('._');

const isRpp = (path) => isRealFile(path) && /\.rpp$/i.test(path);

const lower = (name) => name.toLowerCase().trim();
const jsfxKey = (name) => lower(baseName(name)).replace(/\.jsfx$/, '');

const list = (names) => names.join(', ');

const pass = (id, title, detail = '') => ({ id, ok: true, title, detail });
const fail = (id, title, detail) => ({ id, ok: false, title, detail });

// a check for files the project needs, which must travel in the zip
const included = (id, what, none, needed, missing) => {
  if (missing.length)
    return fail(id, `${what} missing`, `Add ${list(missing)} to your zip.`);
  return needed.length
    ? pass(id, `${what} included`, list(needed))
    : pass(id, none);
};

// data is the zip as a Uint8Array. contestFiles are the names of the original
// multitracks. Throws if the zip can't be read.
export default function checkZip(data, contestFiles = []) {
  const paths = [];
  const sizes = {}; // unpacked size of each path
  const projects = unzipSync(data, {
    // only the project files are unpacked; everything else is just listed
    filter: ({ name, originalSize }) => {
      paths.push(name);
      sizes[name] = originalSize;
      return isRpp(name);
    },
  });

  const files = paths.filter(isRealFile).map(baseName);
  const texts = Object.values(projects)
    .map((bytes) => strFromU8(bytes))
    .filter(isProject);

  if (!texts.length)
    return [
      fail('project', 'No Reaper project found', 'Add your .rpp file to your zip.'),
    ];

  const found = texts.map(analyzeProject);
  const all = (key) => [...new Set(found.flatMap((project) => project[key]))];

  const originals = new Set(contestFiles.map((name) => lower(baseName(name))));
  const isOriginal = (name) => originals.has(lower(name));
  const unchecked = "This month's file list isn't available, so not checked.";

  const inZip = new Set(files.map(lower));
  const jsfxInZip = new Set(files.map(jsfxKey));

  const plugins = [...new Set(found.flatMap((p) => p.plugins.map((x) => x.name)))];
  const jsfx = all('customJsfx');
  const impulses = all('impulses');
  const added = originals.size
    ? all('audioFiles').filter((name) => !isOriginal(name))
    : [];
  const copied = files.filter(isOriginal);
  const mixes = paths
    .filter(
      (path) =>
        isRealFile(path) &&
        /\.flac$/i.test(path) &&
        sizes[path] > MIN_MIX_BYTES &&
        !isOriginal(baseName(path))
    )
    .map(baseName);

  return [
    pass(
      'project',
      'Reaper project found',
      list(Object.keys(projects).map(baseName))
    ),
    plugins.length
      ? fail(
          'plugins',
          'Third-party plugins in your project',
          `Remove or replace: ${list(plugins)}`
        )
      : pass('plugins', 'No third-party plugins'),
    included(
      'jsfx',
      'Custom JSFX',
      'No custom JSFX used',
      jsfx,
      jsfx.filter((name) => !jsfxInZip.has(jsfxKey(name)))
    ),
    included(
      'impulses',
      'ReaVerb impulses',
      'No ReaVerb impulses used',
      impulses,
      impulses.filter((name) => !inZip.has(lower(name)))
    ),
    added.length
      ? fail('samples', 'Added audio in your project', `Remove: ${list(added)}`)
      : pass('samples', 'No added samples', originals.size ? '' : unchecked),
    copied.length
      ? fail('media', 'Original media is in the zip', `Remove: ${list(copied)}`)
      : pass('media', 'Original media left out', originals.size ? '' : unchecked),
    mixes.length
      ? pass('flac', 'FLAC mix found', list(mixes))
      : fail(
          'flac',
          'No FLAC mix found',
          'Add a FLAC of your mix to your zip. It should be larger than 10 MB.'
        ),
  ];
}
