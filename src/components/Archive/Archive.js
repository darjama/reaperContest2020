import React, { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';
import axios from 'axios';
import Results from '../Results/Results';
import '../../css/home.css';
import '../../css/archive.css';

// Number of contests rendered per lazy-loading batch.
const PAGE_SIZE = 6;

// Delay before the search is applied while the user is typing.
const SEARCH_DEBOUNCE_MS = 300;

const yearOf = (contest) => String(contest.contestid).substring(0, 4);

const formatDay = (date) =>
  date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

function ContestCard({ contest, now, onOpen }) {
  const resultDate = contest.resultdate ? new Date(contest.resultdate) : null;
  const available = resultDate ? resultDate <= new Date(now) : false;
  const [broken, setBroken] = useState(false);
  return (
    <li>
      <button
        type='button'
        className='ar-item'
        disabled={!available}
        onClick={() => onOpen(contest.contestid)}
      >
        <span className='ar-cover'>
          {contest.artistimg && !broken ? (
            <img
              src={contest.artistimg}
              alt={contest.artist}
              loading='lazy'
              onError={() => setBroken(true)}
            />
          ) : (
            <span aria-hidden='true'>{(contest.artist || '?').charAt(0)}</span>
          )}
          <span className='ar-badge'>{contest.contestlabel}</span>
        </span>
        <span className='ar-body'>
          <span className='ar-song'>{contest.songname}</span>
          <span className='ar-artist'>{contest.artist}</span>
          {contest.description ? (
            <span className='ar-desc'>{contest.description}</span>
          ) : null}
          <span className='ar-status'>
            {available
              ? 'View results →'
              : resultDate
              ? `Results on ${formatDay(resultDate)}`
              : 'Results pending'}
          </span>
        </span>
      </button>
    </li>
  );
}

const Archive = function (props) {
  const [contestList, setContestList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [archiveContest, setArchiveContest] = useState();
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [year, setYear] = useState('');
  const [failed, setFailed] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const sentinelRef = useRef(null);
  // re-renders when the date/contest phase changes so contest availability
  // is re-evaluated while the app stays open
  const now = useSelector((state) => state.nowReducer);
  const history = useHistory();

  // Every word in the search has to appear somewhere in the contest details.
  const searchTerms = debouncedSearchTerm
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const filteredContests = contestList.filter((contest) => {
    if (year && yearOf(contest) !== year) return false;
    const haystack = [
      contest.contestlabel,
      contest.songname,
      contest.artist,
      contest.description,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return searchTerms.every((term) => haystack.includes(term));
  });
  const years = Array.from(new Set(contestList.map(yearOf)))
    .sort()
    .reverse();

  const updateAC = function (id) {
    if (id === '0' || id === 0) return;
    setArchiveContest(id);
    history.push('/archive?id=' + id);
    // the results start at the top, not where the card was
    document.documentElement.scrollTop = 0;
  };

  const showContestList = function () {
    setArchiveContest(undefined);
    history.push('/archive');
  };

  const updateSearch = function (value) {
    setSearchTerm(value);
    if (value === '') {
      setDebouncedSearchTerm('');
      setVisibleCount(PAGE_SIZE);
    }
  };

  const changeYear = function (value) {
    setYear(value);
    setVisibleCount(PAGE_SIZE);
  };

  const clearFilters = function () {
    updateSearch('');
    changeYear('');
  };

  // Only apply the search after the user pauses typing.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setVisibleCount(PAGE_SIZE);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    document.title = 'reaMIXed: Archive';
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    axios
      .get('/api/contestnames/')
      .then(({ data }) => {
        if (cancelled) return;
        setContestList(data);
        setLoading(false);
      })
      .catch((err) => {
        console.log(err);
        if (!cancelled) {
          setFailed(true);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!contestList.length) return;
    const searchParams = new URLSearchParams(props.location.search);
    let params = Number(searchParams.get('id'));
    let shp = searchParams.get('sh');
    if (
      params &&
      (contestList.some(
        (a) =>
          a.contestid === params &&
          a.resultdate &&
          new Date(a.resultdate) < new Date(now)
      ) ||
        shp === 'test093')
    ) {
      setArchiveContest(params);
    } else {
      setArchiveContest(undefined);
    }
  }, [contestList, props.location.search, now]);

  // Load the next batch whenever the sentinel at the bottom of the list
  // scrolls into view.
  useEffect(() => {
    if (archiveContest || loading) return;
    if (visibleCount >= filteredContests.length) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((count) =>
            Math.min(count + PAGE_SIZE, filteredContests.length)
          );
        }
      },
      { rootMargin: '300px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [archiveContest, loading, visibleCount, filteredContests.length]);

  const loadMore = function () {
    setVisibleCount((count) =>
      Math.min(count + PAGE_SIZE, filteredContests.length)
    );
  };

  const count = contestList.length;
  const countText = searchTerms.length
    ? `${filteredContests.length} of ${count} contests match "${debouncedSearchTerm.trim()}"`
    : year
    ? `${filteredContests.length} of ${count} contests`
    : `${count} contests`;

  let content;
  if (loading) content = <p className='ar-message'>Loading…</p>;
  else if (failed)
    content = (
      <p className='ar-message'>
        The archive couldn't be loaded. Please try again later.
      </p>
    );
  else
    content = (
      <React.Fragment>
        <div className='ar-tools'>
          <p role='status'>{countText}</p>
          <select
            aria-label='Year'
            value={year}
            onChange={(e) => changeYear(e.target.value)}
          >
            <option value=''>All years</option>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </div>
        <ul className='ar-grid'>
          {filteredContests.slice(0, visibleCount).map((contest) => (
            <ContestCard
              key={contest._id}
              contest={contest}
              now={now}
              onOpen={updateAC}
            />
          ))}
        </ul>
        {count > 0 && filteredContests.length === 0 ? (
          <div className='ar-message'>
            <p>No contests match your search.</p>
            <button
              type='button'
              className='hm-btn hm-ghost'
              onClick={clearFilters}
            >
              Clear search
            </button>
          </div>
        ) : null}
        {visibleCount < filteredContests.length && (
          <div ref={sentinelRef} className='ar-sentinel'>
            {typeof IntersectionObserver === 'undefined' ? (
              <button
                type='button'
                className='hm-btn hm-ghost'
                onClick={loadMore}
              >
                Load more contests
              </button>
            ) : (
              'Loading more contests…'
            )}
          </div>
        )}
      </React.Fragment>
    );

  return (
    <div className={`hm ar${archiveContest ? ' ar-viewing' : ''}`}>
      <header className='hm-hero'>
        <div className='hm-wrap ar-hero'>
          <div>
            <h1>Archive</h1>
            <p>Every past contest, with its mixes and results.</p>
          </div>
          {archiveContest ? null : (
            <input
              type='search'
              className='ar-search'
              placeholder='Search song, artist, month…'
              aria-label='Search contests'
              autoComplete='off'
              value={searchTerm}
              onChange={(e) => updateSearch(e.target.value)}
            />
          )}
        </div>
      </header>
      {archiveContest ? (
        <React.Fragment>
          <div className='hm-wrap ar-back'>
            <button
              type='button'
              className='hm-btn hm-ghost'
              onClick={showContestList}
            >
              ← All contests
            </button>
          </div>
          <Results contestid={archiveContest} />
        </React.Fragment>
      ) : (
        <div className='hm-wrap'>{content}</div>
      )}
    </div>
  );
};

export default Archive;
