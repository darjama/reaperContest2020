import * as React from 'react';
import { connect } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import Logo from '/src/assets/reaper_logo.jpg';
import DownloadModal from '../Home/DownloadModal.js';
import '../../css/home.css';
import '../../css/getStarted.css';

const TUKAN_REPO =
  'https://raw.githubusercontent.com/TukanStudios/TUKAN_STUDIOS_PLUGINS/main/index2.xml';

function CopyAddress({ address }) {
  const code = React.useRef(null);
  const [label, setLabel] = React.useState('Copy');

  // selects the text when the clipboard is unavailable, e.g. over plain http
  const select = () => {
    const range = document.createRange();
    range.selectNodeContents(code.current);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    setLabel('Selected');
  };

  const copy = () => {
    if (!navigator.clipboard) return select();
    navigator.clipboard
      .writeText(address)
      .then(() => setLabel('Copied'), select);
  };

  return (
    <div className='gs-url'>
      <code ref={code}>{address}</code>
      <button type='button' onClick={copy}>
        {label}
      </button>
    </div>
  );
}

function GetStarted({ details }) {
  const [showDownload, setShowDownload] = React.useState(false);
  const toggleDownload = () => setShowDownload((open) => !open);
  // keeps query flags such as ?sh= when moving between pages
  const { search, hash } = useLocation();
  const rawuri = details && details.rawuri;
  const to = (pathname) => pathname + search;

  React.useEffect(() => {
    document.title = 'reaMIXed: Getting Started';
  }, []);

  // the page loads lazily, so the browser can't jump to a #section by itself
  React.useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView();
  }, [hash]);

  return (
    <div className='hm gs'>
      <DownloadModal
        open={showDownload}
        toggle={toggleDownload}
        url={rawuri}
      />

      <header className='hm-hero'>
        <div className='hm-wrap gs-hero'>
          <h1 className='gs-title'>Getting Started</h1>
          <p>
            Everything you need to enter your first mix: free-to-try Reaper,
            some optional add-ons, the three steps, and the rules.
          </p>
          <nav className='gs-jumps' aria-label='On this page'>
            <a href='#setup'>Get set up</a>
            <a href='#participate'>How to participate</a>
            <a href='#rules'>Contest rules</a>
          </nav>
        </div>
      </header>

      <div className='hm-wrap'>
        <section id='setup' className='gs-section'>
          <h2>Get set up</h2>

          <div className='hm-card gs-solo'>
            <img className='gs-logo' src={Logo} alt='' />
            <div>
              <h3>Reaper</h3>
              <p>
                A flexible, free-to-try Digital Audio Workstation for Windows,
                macOS and Linux, with a large set of built-in effects. Use its
                included Loudness Meter plugin to check your levels.
              </p>
            </div>
            <a className='hm-btn hm-primary' href='https://reaper.fm'>
              Download Reaper
            </a>
            <p className='gs-tip'>
              <b>Tip: use a portable installation for the contest.</b> It keeps
              its own settings, separate from your everyday Reaper. Choose
              "Portable install" in the Windows installer, then check
              Preferences &gt; Plug-ins &gt; VST and remove your VST folders, so
              you don't use plugins that aren't allowed.
            </p>
          </div>

          <div className='hm-card gs-two' id='reapack'>
            <div>
              <h3>
                ReaPack <span className='gs-badge'>Optional</span>
              </h3>
              <p>
                ReaPack is a free package manager for Reaper. It lets you
                search, install and update add-ons from inside Reaper, including
                many JSFX effects, which are allowed in the contest. Include any
                you use in your upload.
              </p>
              <p>
                To find them, choose{' '}
                <b>Extensions &gt; ReaPack &gt; Browse packages</b> and search by
                name or by what you need, such as "compressor" or "reverb". The{' '}
                <b>Type</b> column shows which results are effects.
              </p>
              <a className='hm-btn hm-ghost' href='https://reapack.com'>
                Get ReaPack
              </a>
            </div>
            <div>
              <h4>Install ReaPack</h4>
              <ol>
                <li>Download the file for your system from reapack.com.</li>
                <li>
                  In Reaper, choose{' '}
                  <b>Options &gt; Show REAPER resource path</b>.
                </li>
                <li>
                  Put the file in the <b>UserPlugins</b> folder and restart
                  Reaper.
                </li>
              </ol>
            </div>
          </div>

          <div className='hm-card gs-two' id='tukan'>
            <div>
              <h3>
                Tukan plugins <span className='gs-badge'>Optional</span>
              </h3>
              <p>
                A free collection of JSFX effects from Tukan Studios. You can
                use them in your mix, and you don't need to include them in your
                upload.
              </p>
            </div>
            <div>
              <h4>Install with ReaPack</h4>
              <ol>
                <li>
                  Choose{' '}
                  <b>Extensions &gt; ReaPack &gt; Import repositories</b> and
                  paste:
                  <CopyAddress address={TUKAN_REPO} />
                </li>
                <li>
                  In <b>Browse packages</b>, search for <b>Tukan</b>, install,
                  and click <b>Apply</b>.
                </li>
              </ol>
            </div>
          </div>
        </section>

        <section id='participate' className='gs-section'>
          <h2>How to participate</h2>
          <div className='gs-steps'>
            <div className='hm-card gs-step'>
              <h3>
                <span className='gs-num'>1</span> Mix
              </h3>
              <ul>
                <li>Download this month's multitrack session.</li>
                <li>Mix it in Reaper, following the contest rules.</li>
              </ul>
              <button
                type='button'
                className='hm-btn hm-primary'
                onClick={toggleDownload}
                disabled={!rawuri}
              >
                Get the Tracks
              </button>
            </div>
            <div className='hm-card gs-step'>
              <h3>
                <span className='gs-num'>2</span> Submit
              </h3>
              <ul>
                <li>Your Reaper project (.rpp)</li>
                <li>A FLAC of your master mix</li>
                <li>Any reverb impulses you used</li>
                <li>
                  Any customized or third-party JSFX (Tukan plugins don't need
                  to be included)
                </li>
              </ul>
              <div className='gs-note'>
                <strong>Don't</strong> include the original media files in your
                upload.
              </div>
              <Link className='hm-btn hm-ghost' to={to('/submit')}>
                Submit Your Mix
              </Link>
            </div>
            <div className='hm-card gs-step' id='vote'>
              <h3>
                <span className='gs-num'>3</span> Vote
              </h3>
              <ul>
                <li>Listen to the submissions.</li>
                <li>Rate every mix except your own, and leave mix notes.</li>
                <li>See who won and explore the other projects.</li>
                <li>
                  The winner helps choose next month's project. And gets the
                  glory, but that's about it.
                </li>
              </ul>
              <Link className='hm-btn hm-ghost' to={to('/vote')}>
                Go to Voting
              </Link>
            </div>
          </div>
        </section>

        <section id='rules' className='gs-section'>
          <h2>Contest rules</h2>
          <div className='gs-rules'>
            <div className='hm-card'>
              <ol>
                <li>
                  <strong>No third-party effects, except JSFX.</strong>
                  <p>
                    So we can all learn from each other's projects, only native
                    Reaper and JSFX effects are allowed. Public domain impulse
                    responses in ReaVerb are permitted if you include them with
                    your files.
                  </p>
                </li>
                <li>
                  <strong>
                    Stay at or under -14 LUFS integrated, with peaks no higher
                    than -1 dBFS.
                  </strong>
                  <p>
                    Measure with the Loudness Meter plugin included with Reaper.
                    Comparing mixes is fairer and easier when loudness is
                    similar.
                  </p>
                </li>
                <li>
                  <strong>
                    No destructive editing, added samples or gluing.
                  </strong>
                  <p>These also limit what others can learn from your project.</p>
                </li>
                <li>
                  <strong>Submit your mix as a 24-bit FLAC.</strong>
                  <p>Use the sample rate of the source files.</p>
                </li>
              </ol>
            </div>
            <div className='gs-specs'>
              <div>
                <b>-14 LUFS</b>
                <span>Loudest allowed, integrated</span>
              </div>
              <div>
                <b>-1 dBFS</b>
                <span>Highest allowed peak</span>
              </div>
              <div>
                <b>24-bit</b>
                <span>FLAC at the source sample rate</span>
              </div>
            </div>
          </div>
        </section>

        <div className='hm-card gs-check'>
          <div>
            <h3>Check your project before you submit</h3>
            <p>
              MixCheck reads your .rpp file and lists VSTs and audio files to
              remove, and JSFX and impulses to include.
            </p>
          </div>
          <Link className='hm-btn hm-primary' to={to('/mixcheck')}>
            Open MixCheck
          </Link>
        </div>

        <p className='gs-help'>
          Questions? Ask on the{' '}
          <a
            href='https://forums.cockos.com/forumdisplay.php?f=24'
            target='_blank'
            rel='noopener noreferrer'
          >
            Reaper forums
          </a>{' '}
          or <Link to={to('/contact')}>contact us</Link>.
        </p>
      </div>
    </div>
  );
}

const mapStateToProps = (state) => {
  return {
    details: state.contestDetailReducer,
  };
};

export default connect(mapStateToProps)(GetStarted);
