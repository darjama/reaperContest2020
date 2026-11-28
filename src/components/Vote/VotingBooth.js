import * as React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import axios from 'axios';
import { addVote, clearVotes } from '../../redux/voting/voteActions';
import { updateNote, clearNotes } from '../../redux/notes/notesActions';
import { validateEmail } from '../common/SharedFormulas';
import MixRow from './MixRow.js';
import PlayerBar from '../common/PlayerBar.js';
import {
  mixUri,
  shuffle,
  reshuffle,
  moveItem,
  buildBallot,
} from './voteHelpers.js';

const NOT_MIXING = 'none';
// how close to an edge, in pixels, a drag starts scrolling the page
const EDGE = 60;
const SCROLL_STEP = 8;

const readStored = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (err) {
    return null;
  }
};

// The open voting page. It is remounted for each contest.
export default function VotingBooth({ contestId, entries, details, resultDay }) {
  const dispatch = useDispatch();
  const ratings = useSelector((state) => state.voteReducer);
  const notes = useSelector((state) => state.noteReducer);
  // '' until they say whether they mixed, then 'none' or their mix number
  const [who, setWho] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [includeNotes, setIncludeNotes] = React.useState(true);
  const [status, setStatus] = React.useState('idle'); // sending, done, failed
  // set once they shuffle, sort or move a mix
  const [arranged, setArranged] = React.useState(null);
  const [openNotes, setOpenNotes] = React.useState([]); // mix numbers
  const [current, setCurrent] = React.useState(null);
  const [playing, setPlaying] = React.useState(false);
  const [dragged, setDragged] = React.useState(null);
  const [over, setOver] = React.useState(null);
  const [lift, setLift] = React.useState(0);
  const dragging = React.useRef(null);

  React.useEffect(
    () => () => {
      if (dragging.current) clearInterval(dragging.current.timer);
    },
    []
  );

  // pick up where this browser left off
  React.useEffect(() => {
    const votes = readStored('votes');
    dispatch(clearVotes());
    if (votes && String(votes.contestId) === contestId)
      Object.keys(votes).forEach((key) => dispatch(addVote(votes[key], key)));
    else localStorage.removeItem('votes');

    const saved = readStored('contestNotes');
    dispatch(clearNotes());
    if (saved && String(saved.contestId) === contestId)
      dispatch(updateNote(saved));
    else localStorage.removeItem('contestNotes');

    const excluded = readStored('excluded');
    if (excluded && String(excluded.contestId) === contestId)
      setWho(
        excluded.mixnum === null ? NOT_MIXING : String(excluded.mixnum)
      );
    else localStorage.removeItem('excluded');

    if (localStorage.getItem('lastVoted') === contestId) setStatus('done');
  }, []);

  React.useEffect(() => {
    if (notes.contestId)
      localStorage.setItem('contestNotes', JSON.stringify(notes));
  }, [notes]);

  const numbers = React.useMemo(
    () => entries.map((entry) => entry.mixnum).sort((a, b) => a - b),
    [entries]
  );
  // a random order to start with
  const initial = React.useMemo(() => shuffle(numbers), [numbers]);
  const ordered =
    arranged && arranged.length === numbers.length ? arranged : initial;

  const voter = entries.find((entry) => String(entry.mixnum) === who);
  const answered = who === NOT_MIXING || !!voter;
  const eligible = numbers.filter((n) => !voter || n !== voter.mixnum);
  const rated = eligible.filter((n) => ratings[n]).length;
  const left = eligible.length - rated;
  const playingNow = playing && answered;
  const currentNum = ordered.includes(current) ? current : ordered[0];
  const entry = entries.find((e) => e.mixnum === currentNum);
  const track = entry && {
    mixnum: entry.mixnum,
    uri: mixUri(contestId, details.prefix, entry.mixnum),
    offset: entry.offset || 0,
    normalize: entry.normalize || 0,
  };
  const position = ordered.indexOf(currentNum);
  const goTo = (index) =>
    setCurrent(ordered[(index + ordered.length) % ordered.length]);

  const play = (mixnum) => {
    if (mixnum === currentNum) setPlaying(!playing);
    else {
      setCurrent(mixnum);
      setPlaying(true);
    }
  };

  // carry on to the next mix, stopping after the last one
  const finished = () => {
    if (position < ordered.length - 1) goTo(position + 1);
    else setPlaying(false);
  };

  const arrange = (next) => {
    // keep the same mix loaded once they've started listening; before that the
    // player follows the top of the list
    if (playing || current !== null) setCurrent(currentNum);
    setArranged(next);
  };

  const move = (mixnum, target, after) => {
    const next = moveItem(ordered, mixnum, target, after);
    if (next !== ordered) arrange(next);
  };

  const step = (mixnum, direction) =>
    move(mixnum, ordered[ordered.indexOf(mixnum) + direction], direction > 0);

  // the mix whose row is under the pointer, looking past the one being carried
  const mixAt = ({ x, y, mixnum }) => {
    const rows = document
      .elementsFromPoint(x, y)
      .map((element) => element.closest('[data-mix]'))
      .filter((row) => row && Number(row.dataset.mix) !== mixnum);
    return rows.length ? Number(rows[0].dataset.mix) : null;
  };

  // moves the carried row with the pointer, including as the page scrolls
  const follow = (state) => {
    setLift(state.y + window.scrollY - state.startY);
    setOver(mixAt(state));
  };

  const endDrag = () => {
    if (dragging.current) clearInterval(dragging.current.timer);
    dragging.current = null;
    setDragged(null);
    setLift(0);
    setOver(null);
  };

  // pointer events, because the browser's own drag and drop ignores touch
  const drag = {
    start: (e, mixnum) => {
      if (!answered || e.button > 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      endDrag();
      const state = {
        mixnum,
        x: e.clientX,
        y: e.clientY,
        startY: e.clientY + window.scrollY, // position on the page
      };
      // scroll while held near the top, or near the player at the bottom
      state.timer = setInterval(() => {
        const player = document.querySelector('.pb-player');
        const bottom = player.getBoundingClientRect().top;
        let by = 0;
        if (state.y < EDGE * 2) by = -SCROLL_STEP;
        else if (state.y > bottom - EDGE) by = SCROLL_STEP;
        if (!by) return;
        window.scrollBy(0, by);
        follow(state);
      }, 16);
      dragging.current = state;
      setDragged(mixnum);
    },
    move: (e) => {
      if (!dragging.current) return;
      dragging.current.x = e.clientX;
      dragging.current.y = e.clientY;
      follow(dragging.current);
    },
    drop: (e) => {
      if (!dragging.current) return;
      const { mixnum } = dragging.current;
      const target = mixAt({ x: e.clientX, y: e.clientY, mixnum });
      endDrag();
      if (target !== null)
        move(mixnum, target, ordered.indexOf(mixnum) < ordered.indexOf(target));
    },
    cancel: endDrag,
  };

  const rate = (mixnum, stars) => {
    dispatch(addVote(stars, mixnum));
    dispatch(addVote(contestId, 'contestId'));
  };

  const allNotesOpen =
    numbers.length > 0 && numbers.every((n) => openNotes.includes(n));

  const toggleNote = (mixnum) =>
    setOpenNotes((open) =>
      open.includes(mixnum)
        ? open.filter((n) => n !== mixnum)
        : open.concat(mixnum)
    );

  const writeNote = (mixnum, text) =>
    dispatch(updateNote({ [mixnum]: text, contestId }));

  const chooseVoter = (value) => {
    setWho(value);
    if (!value) {
      setPlaying(false);
      localStorage.removeItem('excluded');
      return;
    }
    const mixnum = value === NOT_MIXING ? null : Number(value);
    localStorage.setItem('excluded', JSON.stringify({ mixnum, contestId }));
  };

  const emailOk = validateEmail(email);
  const missing = [];
  if (!answered) missing.push('answer "Did you submit a mix?"');
  else {
    if (left) missing.push(`rate ${left} more`);
    if (!voter && !emailOk) missing.push('add your email');
  }
  const ready = !missing.length && eligible.length > 0;

  const submit = (e) => {
    e.preventDefault();
    if (!ready || status === 'sending') return;
    setStatus('sending');
    const ballot = buildBallot({
      ratings,
      notes,
      eligible,
      includeNotes,
      contestId,
    });
    const respondant = voter
      ? `${voter.mixnum}-${voter.contestant}`
      : email;
    axios
      .post('/api/addVote', { ...ballot, respondant })
      .then(() => {
        localStorage.setItem('lastVoted', contestId);
        localStorage.removeItem('votes');
        localStorage.removeItem('contestNotes');
        setStatus('done');
      })
      .catch((err) => {
        console.log(err);
        setStatus('failed');
      });
  };

  const nextVoter = () => {
    ['lastVoted', 'votes', 'contestNotes', 'excluded'].forEach((key) =>
      localStorage.removeItem(key)
    );
    dispatch(clearVotes());
    dispatch(clearNotes());
    setPlaying(false);
    setCurrent(null);
    setArranged(null);
    setOpenNotes([]);
    setWho('');
    setEmail('');
    setIncludeNotes(true);
    setStatus('idle');
  };

  const names = entries
    .slice()
    .sort((a, b) =>
      (a.contestant || '').localeCompare(b.contestant || '', undefined, {
        sensitivity: 'base',
      })
    );

  return (
    <React.Fragment>
      <div className='hm-wrap vt-layout'>
        <div className='vt-stack'>
          <section className='hm-card vt-who'>
            <div>
              <h2>Did you submit a mix?</h2>
              <p>
                Answer this to unlock the player and voting. Picking your name
                leaves your own mix off your ballot.
              </p>
            </div>
            <label>
              Voting as
              <select
                value={answered ? who : ''}
                onChange={(e) => chooseVoter(e.target.value)}
              >
                <option value=''>Choose one</option>
                <option value={NOT_MIXING}>I didn't mix this month</option>
                {names.map(({ _id, mixnum, contestant }) => (
                  <option key={_id} value={mixnum}>
                    {contestant || `Mix ${mixnum} (no name)`}
                  </option>
                ))}
              </select>
            </label>
          </section>
          <div className='vt-tools'>
            <button
              type='button'
              className='vt-allnotes'
              onClick={() => setOpenNotes(allNotesOpen ? [] : numbers)}
            >
              {allNotesOpen ? 'Hide all notes' : 'Show all notes'}
            </button>
            <button type='button' onClick={() => arrange(reshuffle(ordered))}>
              Shuffle
            </button>
            <button type='button' onClick={() => arrange(numbers)}>
              By number
            </button>
          </div>
          <ul className='vt-mixes'>
            {ordered.map((mixnum, index) => (
              <MixRow
                key={mixnum}
                mixnum={mixnum}
                current={mixnum === currentNum}
                playing={playingNow}
                locked={!answered}
                mine={!!voter && voter.mixnum === mixnum}
                rating={ratings[mixnum]}
                note={notes[mixnum]}
                first={index === 0}
                last={index === ordered.length - 1}
                lift={dragged === mixnum ? lift : null}
                over={over === mixnum}
                noteOpen={openNotes.includes(mixnum)}
                onToggleNote={toggleNote}
                onPlay={play}
                onRate={rate}
                onNote={writeNote}
                onStep={step}
                drag={drag}
              />
            ))}
            {!ordered.length ? (
              <li className='vt-mix'>There are no mixes to show yet.</li>
            ) : null}
          </ul>
        </div>

        <aside className='vt-side'>
          {status === 'done' ? (
            <section className='hm-card'>
              <h2>Thanks for voting!</h2>
              <p>Results are announced on {resultDay}.</p>
              <button
                type='button'
                className='hm-btn hm-ghost'
                onClick={nextVoter}
              >
                Let someone else vote
              </button>
            </section>
          ) : (
            <form className='hm-card' onSubmit={submit} noValidate>
              <h2>Your ballot</h2>
              <p>
                {answered
                  ? `${rated} of ${eligible.length} mixes rated`
                  : 'The player and voting are locked until you say whether you submitted a mix.'}
              </p>
              <div className='vt-meter'>
                <i
                  style={{
                    width: `${
                      answered && eligible.length
                        ? (100 * rated) / eligible.length
                        : 0
                    }%`,
                  }}
                />
              </div>
              {voter ? null : (
                <label className='vt-field'>
                  Email
                  <input
                    type='email'
                    placeholder='you@example.com'
                    autoComplete='email'
                    disabled={!answered}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
              )}
              <label className='vt-check'>
                <input
                  type='checkbox'
                  disabled={!answered}
                  checked={includeNotes}
                  onChange={() => setIncludeNotes(!includeNotes)}
                />
                <span>Share my notes anonymously on the results page</span>
              </label>
              <button
                type='submit'
                className='hm-btn hm-primary'
                disabled={!ready || status === 'sending'}
              >
                {status === 'sending' ? 'Sending…' : 'Submit vote'}
              </button>
              <p className='vt-hint'>
                {missing.length
                  ? `To submit: ${missing.join(', ')}.`
                  : 'Ready to submit.'}
              </p>
              {status === 'failed' ? (
                <p className='vt-failed' role='alert'>
                  Your vote didn't go through. Please try again.
                </p>
              ) : null}
              <p className='vt-hint'>
                Ratings and notes are saved in this browser as you go.
              </p>
            </form>
          )}
          <section className='hm-card'>
            <h2>Listen offline</h2>
            <p>All of this month's mixes as FLAC files in one zip.</p>
            <a
              className='hm-btn hm-ghost'
              href={`https://flac.reamixed.com/${contestId}/${contestId}flacs.zip`}
              download
            >
              Download all mixes
            </a>
          </section>
        </aside>
      </div>
      <PlayerBar
        track={track}
        markers={details.markers || []}
        locked={!answered || !track}
        playing={playingNow}
        setPlaying={setPlaying}
        onPrev={() => goTo(position - 1)}
        onNext={() => goTo(position + 1)}
        onFinished={finished}
      />
    </React.Fragment>
  );
}
