import * as React from 'react';
import { useSelector } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import { isProject } from './analyzeProject';
import projectChecks, { verdict } from './projectChecks';
import '../../css/home.css';
import '../../css/submit.css';
import '../../css/mixcheck.css';

const ICONS = { ok: '✓', fail: '✕', warn: '!' };
const WORDS = { ok: 'Passed', fail: 'Problem', warn: 'Note' };

const PROMPT = 'Drop your .rpp here, or choose a file';

function Report({ rows }) {
  const [state, text] = verdict(rows);
  return (
    <div className='sb-report'>
      <div className={`sb-verdict sb-${state}`}>{text}</div>
      <ul>
        {rows.map(({ id, state, title, detail, items }) => (
          <li key={id} className={`sb-${state}`}>
            <i role='img' aria-label={WORDS[state]}>
              {ICONS[state]}
            </i>
            <div>
              {title}
              {detail ? <small>{detail}</small> : null}
              {items.map((item) => (
                <code key={item}>{item}</code>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function MixCheck() {
  const details = useSelector((state) => state.contestDetailReducer);
  const now = new Date(useSelector((state) => state.nowReducer));
  const { search } = useLocation();
  const [project, setProject] = React.useState(null); // {name, text}
  const [error, setError] = React.useState('');
  const [dragging, setDragging] = React.useState(false);
  // only the latest chosen file may report its result
  const latest = React.useRef(0);

  React.useEffect(() => {
    document.title = 'reaMIXed: MixCheck';
  }, []);

  const { startdate, duedate, audiofiles } = details || {};
  const testing = new URLSearchParams(search).get('sh') === 'test093';
  const submissionsOpen =
    testing || (now >= new Date(startdate) && now <= new Date(duedate));

  const choose = (file) => {
    if (!file) return;
    const ticket = ++latest.current;
    setProject(null);
    setError('');
    const unreadable = `${file.name} is not a Reaper project. Choose a .rpp file.`;
    if (!/\.rpp$/i.test(file.name)) {
      setError(unreadable);
      return;
    }
    file
      .text()
      .then((text) => {
        if (ticket !== latest.current) return;
        if (isProject(text)) setProject({ name: file.name, text });
        else setError(unreadable);
      })
      .catch((err) => {
        console.log(err);
        if (ticket === latest.current) setError(`Couldn't read ${file.name}.`);
      });
  };

  const drag = (over) => (e) => {
    e.preventDefault();
    setDragging(over);
  };

  return (
    <div className='hm mc'>
      <header className='hm-hero'>
        <div className='hm-wrap mc-hero'>
          <h1>MixCheck</h1>
          <p>
            Check your Reaper project against the contest rules while you're
            still mixing.
          </p>
        </div>
      </header>
      <div className='hm-wrap mc-layout'>
        <section className='hm-card'>
          <h2>Add your project file</h2>
          <label
            className={`sb-drop${dragging ? ' sb-over' : ''}`}
            onDragOver={drag(true)}
            onDragLeave={drag(false)}
            onDrop={(e) => {
              drag(false)(e);
              choose(e.dataTransfer.files[0]);
            }}
          >
            <svg viewBox='0 0 24 24' aria-hidden='true'>
              <path d='M12 16V4M7 9l5-5 5 5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4' />
            </svg>
            <b>{project ? project.name : PROMPT}</b>
            <small>It is read in your browser and isn't uploaded.</small>
            <input
              type='file'
              accept='.rpp'
              onChange={(e) => {
                choose(e.target.files[0]);
                // lets the same file be picked again after fixing it
                e.target.value = '';
              }}
            />
          </label>
          {error ? (
            <div className='sb-error' role='alert'>
              {error}
            </div>
          ) : null}
          <div aria-live='polite'>
            {/* checked on render, in case the file list arrives afterwards */}
            {project ? (
              <Report rows={projectChecks(project.text, audiofiles || [])} />
            ) : null}
          </div>
        </section>

        <aside className='mc-side'>
          {submissionsOpen ? (
            <section className='hm-card'>
              <h3>Ready to submit?</h3>
              <p>
                The Submit page runs these checks again on your zip, and also
                looks for your FLAC mix and the files you need.
              </p>
              <Link className='hm-btn hm-primary' to={'/submit' + search}>
                Submit Your Mix
              </Link>
            </section>
          ) : null}
          <section className='hm-card'>
            <h3>What's allowed</h3>
            <p>
              Reaper's own native VST plugins and JSFX, as well as Tukan
              plugins, are allowed and don't need to be included with your
              submission.
            </p>
            <p>
              Any other JSFX you use should be included, along with any impulse
              responses used in ReaVerb.
            </p>
            <p>
              <Link to={`/getstarted${search}#rules`}>
                Read the contest rules
              </Link>
            </p>
          </section>
          <section className='hm-card'>
            <h3>What's not allowed</h3>
            <ul>
              <li>Glued audio files</li>
              <li>Third-party VST effects</li>
              <li>Samples</li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
