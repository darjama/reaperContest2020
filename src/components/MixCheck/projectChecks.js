// The MixCheck results for a project file. Each row is
// {id, state, title, detail, items}: 'fail' has to be removed from the project,
// 'warn' needs attention (usually a file to include) and 'ok' passed.
import analyzeProject, { baseName } from './analyzeProject';

const lower = (name) => baseName(name).toLowerCase().trim();

const row = (id, state, title, detail = '', items = []) => ({
  id,
  state,
  title,
  detail,
  items,
});

const include = (id, what, none, names) =>
  names.length
    ? row(id, 'warn', `Include these ${what}`, 'Add them to your zip.', names)
    : row(id, 'ok', none);

// contestFiles are the names of the original multitracks
export default function projectChecks(text, contestFiles = []) {
  const project = analyzeProject(text);
  const originals = new Set(contestFiles.map(lower));

  const plugins = [
    ...new Set(
      project.plugins.map(({ name, track }) =>
        track === 'master'
          ? `${name} on the master track`
          : `${name} on track ${track}`
      )
    ),
  ];
  const added = project.audioFiles.filter((file) => !originals.has(lower(file)));

  let audio;
  if (!originals.size)
    audio = row(
      'samples',
      'warn',
      'Added audio not checked',
      "This month's file list isn't available."
    );
  else if (added.length)
    audio = row(
      'samples',
      'fail',
      'Added audio in your project',
      'Remove these files.',
      added
    );
  else audio = row('samples', 'ok', 'No added audio files');

  return [
    plugins.length
      ? row(
          'plugins',
          'fail',
          'Third-party plugins found',
          'Remove or replace these before submitting.',
          plugins
        )
      : row('plugins', 'ok', 'No third-party plugins'),
    audio,
    include('jsfx', 'JSFX', 'No custom JSFX to include', project.customJsfx),
    include(
      'impulses',
      'impulses',
      'No impulses to include',
      project.impulses
    ),
  ];
}

export const verdict = (rows) => {
  if (rows.some((r) => r.state === 'fail'))
    return ['fail', 'Your project needs changes before you submit.'];
  if (rows.some((r) => r.state === 'warn'))
    return ['warn', 'Your project looks fine. Check the notes below.'];
  return ['ok', 'Your project passed every check.'];
};
