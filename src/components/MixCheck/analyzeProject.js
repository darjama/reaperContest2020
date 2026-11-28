// Reads the text of a Reaper project (.rpp) and reports what it uses. Shared
// by the MixCheck page and the checks on the Submit page.
import nativeVsts from './nativeVsts';
import nativeJsfx from './nativeJsfx';
import tukanJsfx from './tukanJsfx';

const IMPULSE_FILE = /\.(wav|w64|rf64|bwf|aif|aiff|flac|wv|ogg|mp3)$/i;

const stockVsts = new Set(nativeVsts.map((name) => name.toLowerCase()));
const stockJsfx = new Set([...nativeJsfx, ...tukanJsfx]);

export const baseName = (path) => path.split(/[/\\]/).pop();

const unique = (list) => [...new Set(list)].sort();

// splits a project line into its words, keeping quoted text together
const tokens = (line) =>
  [...line.matchAll(/"([^"]*)"|'([^']*)'|`([^`]*)`|(\S+)/g)].map(
    (m) => m[1] ?? m[2] ?? m[3] ?? m[4]
  );

const decodeBase64 = (text) => {
  const binary =
    typeof atob === 'function'
      ? atob(text)
      : Buffer.from(text, 'base64').toString('binary');
  return binary;
};

// plugin settings are stored as bytes; file names in them are UTF-8
const fromUtf8 = (binary) => {
  try {
    return decodeURIComponent(
      binary.replace(
        /[\s\S]/g,
        (c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')
      )
    );
  } catch (err) {
    return binary;
  }
};

// the impulse files named in a ReaVerb's settings, which start at lines[start]
const impulsesAt = (lines, start) => {
  let settings = '';
  for (let i = start; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!/^[A-Za-z0-9+/=]+$/.test(line)) break;
    settings += decodeBase64(line);
  }
  return settings
    .split('\0')
    .map((part) => baseName(fromUtf8(part)))
    .filter((name) => IMPULSE_FILE.test(name));
};

export const isProject = (text) => text.includes('<REAPER_PROJECT');

export default function analyzeProject(text) {
  const plugins = [];
  const jsfx = [];
  const impulses = [];
  const audioFiles = [];
  let track = 0; // 0 is the master track

  // Reaper writes \r\n on Windows and may write \n elsewhere
  const lines = text.split(/\r?\n/);
  lines.forEach((raw, i) => {
    const line = raw.trim();

    if (/^<TRACK\b/.test(line)) track++;

    const plugin = line.match(/^<(VST|AU|CLAP|LV2|DX)\s+(.*)$/);
    if (plugin) {
      const [type, rest] = [plugin[1], tokens(plugin[2])];
      const name = rest[0] || type;
      const file = baseName(rest[1] || '')
        .split('.')[0]
        .toLowerCase();
      const stock = type === 'VST' && stockVsts.has(file);
      if (!stock) plugins.push({ name, track: track || 'master' });
      if (stock && file === 'reaverb') impulses.push(...impulsesAt(lines, i + 1));
    }

    const effect = line.match(/^<JS\s+(.*)$/);
    if (effect) {
      const name = tokens(effect[1])[0];
      if (name) jsfx.push(name);
    }

    const source = line.match(/^FILE\s+(.*)$/);
    if (source) {
      const path = tokens(source[1])[0];
      if (path) audioFiles.push(baseName(path));
    }
  });

  return {
    plugins,
    customJsfx: unique(jsfx.filter((name) => !stockJsfx.has(name))),
    impulses: unique(impulses),
    audioFiles: unique(audioFiles),
  };
}
