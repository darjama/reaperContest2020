import * as React from 'react';
import { useSelector } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';
import { Countdown, useNow } from '../Home/HomeContest.js';
import VotingBooth from './VotingBooth.js';
import '../../css/home.css';
import '../../css/ballot.css';

const formatDay = (value) =>
  new Date(value).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

// its own component so the page doesn't re-render every second
function VotingCountdown({ end }) {
  const now = useNow();
  return (
    <Countdown
      phase={{ countdown: 'Voting ends in', target: end }}
      now={now}
    />
  );
}

function Closed({ title, text, to, action }) {
  const { search } = useLocation();
  return (
    <div className='hm-wrap vt-closed'>
      <div className='hm-card'>
        <h2>{title}</h2>
        <p>{text}</p>
        <Link className='hm-btn hm-ghost' to={to + search}>
          {action}
        </Link>
      </div>
    </div>
  );
}

export default function Vote() {
  const details = useSelector((state) => state.contestDetailReducer);
  const entries = useSelector((state) => state.entriesDetailReducer);
  // ticks whenever the contest phase changes while the app stays open
  const now = new Date(useSelector((state) => state.nowReducer));
  const { search } = useLocation();

  React.useEffect(() => {
    document.title = 'reaMIXed: Vote';
  }, []);

  const { votestart, voteend, resultdate, songname, artist, contestid } =
    details || {};
  const start = new Date(votestart);
  const end = new Date(voteend);
  // details is {} while loading and null when there is no contest
  const loading = details != null && !votestart;
  const testing = new URLSearchParams(search).get('sh') === 'test093';
  const inWindow = now >= start && now <= end;
  const open = !!votestart && (testing || inWindow);
  const contestId = String(
    contestid || now.getFullYear() * 100 + now.getMonth() + 1
  );

  let content;
  if (loading)
    content = (
      <div className='hm-wrap vt-closed'>
        <p>Loading…</p>
      </div>
    );
  else if (open)
    content = (
      <VotingBooth
        key={contestId}
        contestId={contestId}
        entries={entries}
        details={details}
        resultDay={formatDay(resultdate)}
      />
    );
  else if (now < start)
    content = (
      <Closed
        title="Voting hasn't started yet"
        text={`Come back on ${formatDay(start)}.`}
        to='/getstarted#rules'
        action='Read the Rules'
      />
    );
  else if (now > end)
    content =
      now >= new Date(resultdate) ? (
        <Closed
          title='Voting is over'
          text='The results are in.'
          to='/results'
          action='See the Results'
        />
      ) : (
        <Closed
          title='Voting is over'
          text={`Results are announced on ${formatDay(resultdate)}.`}
          to='/'
          action='Back to Home'
        />
      );
  else
    content = (
      <Closed
        title='No contest right now'
        text='There is nothing to vote on at the moment. Please check back soon.'
        to='/'
        action='Back to Home'
      />
    );

  return (
    <div className='hm vt'>
      <header className='hm-hero'>
        <div className='hm-wrap vt-hero'>
          <div>
            <h1>{open ? 'Voting is Open' : 'Voting'}</h1>
            {songname ? (
              <p>
                This month's song:{' '}
                <b>
                  "{songname}" by {artist}
                </b>
                {open ? (
                  <React.Fragment>
                    <br />
                    Listen to the mixes and rate each one.
                  </React.Fragment>
                ) : null}
              </p>
            ) : null}
          </div>
          {inWindow ? <VotingCountdown end={end} /> : null}
        </div>
      </header>
      {content}
    </div>
  );
}
