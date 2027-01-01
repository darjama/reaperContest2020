import * as React from 'react';
import { connect } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import checkZip from './checkZip';
import { validateEmail } from '../common/SharedFormulas';
import { Countdown, useNow } from '../Home/HomeContest.js';
import '../../css/home.css';
import '../../css/submit.css';

export const MAX_BYTES = 105 * 1024 * 1024;

const formatDay = (value) =>
  new Date(value).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

// new tabs, so following a link doesn't lose a filled in form
function NewTabLink({ to, children }) {
  const { search } = useLocation();
  return (
    <Link to={to + search} target='_blank'>
      {children}
    </Link>
  );
}

function Report({ checks, error }) {
  const blocked = error || checks.some((check) => !check.ok);
  return (
    <div className='sb-report'>
      <div className={`sb-verdict ${blocked ? 'sb-fail' : 'sb-ok'}`}>
        {blocked ? (
          <React.Fragment>
            {error ||
              "This zip can't be submitted yet. Fix these problems, then add it again."}
            <span>
              Think it was blocked in error?{' '}
              <NewTabLink to='/contact'>Use the contact form</NewTabLink> and
              we'll help.
            </span>
          </React.Fragment>
        ) : (
          'Your zip passed every check.'
        )}
      </div>
      <ul>
        {checks.map(({ id, ok, title, detail }) => (
          <li key={id} className={ok ? 'sb-ok' : 'sb-fail'}>
            <i role='img' aria-label={ok ? 'Passed' : 'Problem'}>
              {ok ? '✓' : '✕'}
            </i>
            <div>
              {title}
              {detail ? <small>{detail}</small> : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SubmitForm({ contestFiles }) {
  const [file, setFile] = React.useState(null);
  const [fileError, setFileError] = React.useState('');
  const [result, setResult] = React.useState(null); // {checks, error}
  const [checking, setChecking] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const [email, setEmail] = React.useState('');
  const [emailLeft, setEmailLeft] = React.useState(false);
  const [contestant, setContestant] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [status, setStatus] = React.useState('idle'); // sending, done, failed
  const [progress, setProgress] = React.useState(0);
  // only the latest chosen file may report its result
  const latest = React.useRef(0);

  const emailOk = validateEmail(email);
  const passed =
    result && !result.error && result.checks.every((check) => check.ok);
  const sending = status === 'sending';

  const choose = async (chosen) => {
    if (!chosen || sending) return;
    const ticket = ++latest.current;
    setStatus('idle');
    setResult(null);
    setFile(null);
    setChecking(false);

    let error = '';
    if (!/\.zip$/i.test(chosen.name))
      error = `${chosen.name} is not a zip file. Choose a .zip.`;
    else if (chosen.size > MAX_BYTES)
      error = `${chosen.name} is over 105 MB. Check you left out the original media files, or contact us to deliver it another way.`;
    setFileError(error);
    if (error) return;

    setFile(chosen);
    setChecking(true);
    let next;
    try {
      const data = new Uint8Array(await chosen.arrayBuffer());
      next = { checks: checkZip(data, contestFiles) };
    } catch (err) {
      console.log(err);
      next = {
        checks: [],
        error:
          "We couldn't read this zip. Zip it again without a password and retry.",
      };
    }
    if (ticket !== latest.current) return;
    setResult(next);
    setChecking(false);
  };

  const upload = (e) => {
    e.preventDefault();
    if (!passed || !emailOk || sending) return;
    setStatus('sending');
    setProgress(0);
    const filename = Date.now().toString() + '-' + file.name;
    const entry = { email, message, filename, contestant, success: false };
    const record = () =>
      axios.post('/api/entry', entry).catch((err) => console.log(err));

    axios
      .get(`/api/upload?filename=${encodeURIComponent(filename)}`)
      .then(({ data }) =>
        // the server says which headers its link was signed with
        axios.put(data.url, file, {
          onUploadProgress: (event) => setProgress(event.loaded / event.total),
          headers: data.headers,
        })
      )
      .then(() => {
        entry.success = true;
        record();
        setStatus('done');
      })
      .catch((err) => {
        console.log(err);
        record();
        setStatus('failed');
      });
  };

  const startOver = () => {
    setFile(null);
    setResult(null);
    setStatus('idle');
  };

  if (status === 'done')
    return (
      <div className='hm-card sb-panel'>
        <h2>Upload complete</h2>
        <p>
          Thanks for entering! Come back when voting opens to hear everyone's
          mixes.
        </p>
        <button type='button' className='hm-btn hm-ghost' onClick={startOver}>
          Submit another file
        </button>
      </div>
    );

  const missing = [];
  if (!result) missing.push('add your zip');
  else if (!passed) missing.push('fix the zip problems');
  if (!emailOk) missing.push('add your email');
  const percent = Math.round(progress * 100);

  const drag = (over) => (e) => {
    e.preventDefault();
    setDragging(over);
  };

  return (
    <form className='sb-stack' onSubmit={upload} noValidate>
      <section className='hm-card'>
        <h2>
          <span className='sb-num'>1</span> Add your zip file
        </h2>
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
          <b>
            {file
              ? `${file.name} (${(file.size / 1048576).toFixed(1)} MB)`
              : 'Drop your zip here, or choose a file'}
          </b>
          <small>
            One .zip file, up to 105 MB. We check it before anything is
            uploaded.
          </small>
          <input
            type='file'
            accept='.zip'
            disabled={sending}
            onChange={(e) => {
              choose(e.target.files[0]);
              // lets the same file be picked again after fixing it
              e.target.value = '';
            }}
          />
        </label>
        {fileError ? <div className='sb-error'>{fileError}</div> : null}
        <div aria-live='polite'>
          {checking ? <p className='sb-checking'>Checking your zip…</p> : null}
          {result ? <Report {...result} /> : null}
        </div>
      </section>

      <section className='hm-card'>
        <h2>
          <span className='sb-num'>2</span> About you
        </h2>
        <label className='sb-field'>
          Email address
          <input
            type='email'
            placeholder='you@example.com'
            autoComplete='off'
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setEmailLeft(true)}
          />
        </label>
        {emailLeft && email && !emailOk ? (
          <div className='sb-error'>Enter a valid email address.</div>
        ) : null}
        <label className='sb-field'>
          Contestant name
          <input
            type='text'
            placeholder='Your Reaper forum username, or your name'
            autoComplete='off'
            value={contestant}
            onChange={(e) => setContestant(e.target.value)}
          />
        </label>
        <label className='sb-field'>
          Message <span>(optional)</span>
          <textarea
            rows='3'
            placeholder='Say hi'
            autoComplete='off'
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </label>
        <p className='sb-why'>
          By submitting you confirm your mix follows the{' '}
          <NewTabLink to='/getstarted#rules'>contest rules</NewTabLink>,
          including the loudness limits.
        </p>
        <div className='sb-send'>
          <button
            type='submit'
            className='hm-btn hm-primary'
            disabled={!passed || !emailOk || sending}
          >
            Submit My Mix
          </button>
          <span className='sb-why'>
            {missing.length
              ? `To submit: ${missing.join(', ')}.`
              : 'Ready to send.'}
          </span>
        </div>
        {sending ? (
          <div className='sb-progress' role='status'>
            Uploading… {percent}%
            <div>
              <i style={{ width: `${percent}%` }} />
            </div>
          </div>
        ) : null}
        {status === 'failed' ? (
          <div className='sb-verdict sb-fail sb-progress' role='alert'>
            There was an error with your upload. Please try again later, or{' '}
            <NewTabLink to='/contact'>use the contact page</NewTabLink> to
            arrange sending a link to your file.
          </div>
        ) : null}
      </section>
    </form>
  );
}

function Closed({ title, text, to, action }) {
  const { search } = useLocation();
  return (
    <div className='hm-card sb-panel'>
      <h2>{title}</h2>
      <p>{text}</p>
      <div>
        <Link className='hm-btn hm-primary' to={to + search}>
          {action}
        </Link>
        <Link className='hm-btn hm-ghost' to={'/' + search}>
          Back to Home
        </Link>
      </div>
    </div>
  );
}

function Submit({ details }) {
  const now = useNow();
  const { search } = useLocation();

  React.useEffect(() => {
    document.title = 'reaMIXed: Submit Your Mix';
  }, []);

  const { startdate, duedate, votestart, songname, artist, audiofiles } =
    details || {};
  const start = new Date(startdate);
  const due = new Date(duedate);
  // details is {} while loading and null when there is no contest
  const loading = details != null && !startdate;
  const testing = new URLSearchParams(search).get('sh') === 'test093';
  const open = testing || (now >= start && now <= due);

  let content;
  if (loading) content = <p>Loading…</p>;
  else if (open)
    content = (
      <div className='sb-layout'>
        <SubmitForm contestFiles={audiofiles || []} />
        <aside className='sb-stack'>
          <div className='hm-card'>
            <h3>What goes in the zip</h3>
            <ul>
              <li>Reaper project (.rpp)</li>
              <li>24-bit FLAC of your master</li>
              <li>Reverb impulses you used</li>
              <li>Custom or third-party JSFX (not Tukan)</li>
            </ul>
            <div className='sb-note'>
              <b>Leave out</b> the original media files.
            </div>
          </div>
          <div className='hm-card'>
            <h3>Too big or stuck?</h3>
            <p>
              <NewTabLink to='/contact'>Contact us</NewTabLink> to deliver your
              file another way.
            </p>
          </div>
        </aside>
      </div>
    );
  else if (now < start)
    content = (
      <Closed
        title="The contest hasn't started yet"
        text={`Come back on ${formatDay(start)}.`}
        to='/getstarted#rules'
        action='Read the Rules'
      />
    );
  else if (now > due)
    content = (
      <Closed
        title='Submissions are closed'
        text={`You've missed this month's deadline. Come back on ${formatDay(
          votestart
        )} to cast your vote.`}
        to='/getstarted#vote'
        action='How Voting Works'
      />
    );
  else
    content = (
      <Closed
        title='No contest right now'
        text='There is nothing to submit to at the moment. Please check back soon.'
        to='/getstarted'
        action='Get Started'
      />
    );

  return (
    <div className='hm sb'>
      <header className='hm-hero'>
        <div className='hm-wrap sb-hero'>
          <div>
            <h1>Submit Your Mix</h1>
            {songname ? (
              <p>
                "{songname}" by {artist}
              </p>
            ) : null}
          </div>
          {now >= start && now <= due ? (
            <Countdown
              phase={{ countdown: 'Submissions due in', target: due }}
              now={now}
            />
          ) : null}
        </div>
      </header>
      <div className='hm-wrap sb-body'>{content}</div>
    </div>
  );
}

const mapStateToProps = (state) => {
  return {
    details: state.contestDetailReducer,
  };
};

export default connect(mapStateToProps)(Submit);
