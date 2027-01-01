import * as React from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import ResultsBoard from './ResultsBoard.js';
import { summarize } from './resultsData.js';
import { Countdown, useNow } from '../Home/HomeContest.js';
import '../../css/home.css';
import '../../css/results.css';

const get = (url) => axios.get(url).then((res) => res.data);

// With a contestid it loads that contest, otherwise the latest published one.
const load = async (contestid) => {
  const details = contestid
    ? await get(
        `/api/contests/${String(contestid).substring(4)}/${String(
          contestid
        ).substring(0, 4)}`
      )
    : await get('/api/resultscontest');
  if (!details) return { empty: true };
  const id = contestid || details.contestid;
  const [votes, entries] = await Promise.all([
    get(`/api/resultsdata/${id}`),
    get(`/api/entries/${id}`),
  ]);
  return { details, summary: summarize(entries, votes) };
};

function NextContest({ start }) {
  const now = useNow();
  if (!(start > now)) return null;
  return (
    <Countdown
      phase={{ countdown: 'Next contest starts in', target: start }}
      now={now}
    />
  );
}

// Shown on its own page, and inside the Archive when given a contestid
export default function Results({ contestid }) {
  const [state, setState] = React.useState({ loading: true });
  // changes only when the date/contest phase changes, so the published
  // results are reloaded once this contest's result date is reached
  const now = useSelector((store) => store.nowReducer);
  const archive = !!contestid;
  const reload = archive ? null : now;
  const shownFor = React.useRef(contestid);

  React.useEffect(() => {
    if (!archive) document.title = 'reaMIXed: Results';
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    if (shownFor.current !== contestid) setState({ loading: true });
    shownFor.current = contestid;
    load(contestid)
      .then((result) => {
        if (!cancelled) setState(result);
      })
      .catch((err) => {
        console.log(err);
        // a failed refresh leaves what is already on screen
        if (!cancelled)
          setState((old) => (old.summary ? old : { failed: true }));
      });
    return () => {
      cancelled = true;
    };
  }, [contestid, reload]);

  const { loading, failed, empty, details, summary } = state;

  const song = details ? (
    <p>
      <b>"{details.songname}"</b> by {details.artist}
    </p>
  ) : null;

  return (
    <div className={`hm rs${archive ? ' rs-archive' : ''}`}>
      {archive ? (
        details ? (
          <div className='hm-wrap rs-title'>
            <h2>{details.contestlabel} Contest Results</h2>
            {song}
          </div>
        ) : null
      ) : (
        <header className='hm-hero'>
          <div className='hm-wrap rs-hero'>
            <div>
              <h1>Results</h1>
              {song}
              {details ? <p>{details.contestlabel} contest</p> : null}
            </div>
            {details ? (
              <NextContest start={new Date(details.nextstart)} />
            ) : null}
          </div>
        </header>
      )}
      {summary ? (
        <ResultsBoard
          key={details.contestid}
          details={details}
          summary={summary}
          latest={!archive}
        />
      ) : (
        <div className='hm-wrap rs-message' role='status'>
          {loading ? 'Loading…' : null}
          {empty ? 'There are no results to show yet.' : null}
          {failed
            ? "The results couldn't be loaded. Please try again later."
            : null}
        </div>
      )}
    </div>
  );
}
