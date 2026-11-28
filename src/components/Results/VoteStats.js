import * as React from 'react';

const STARS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
const SCALE = [0, 1, 2, 3, 4, 5];
const height = (stars) => `${stars * 20}%`;

const VIEWS = {
  spread: 'Number of ratings at each star value',
  voter: 'Each voter’s average (dot) and range (line), in stars',
};

export default function VoteStats({ voters }) {
  const [view, setView] = React.useState('spread');
  const [tip, setTip] = React.useState('');

  let columns;
  if (view === 'spread') {
    const all = voters.reduce((list, v) => list.concat(v.ratings), []);
    const counts = STARS.map((star) => all.filter((r) => r === star).length);
    const most = Math.max(1, ...counts);
    columns = STARS.map((star, i) => ({
      key: star,
      axis: star,
      tip: `${counts[i]} ratings of ${star} stars`,
      mark: (
        <React.Fragment>
          <span>{counts[i]}</span>
          <b style={{ height: `${(88 * counts[i]) / most}%` }} />
        </React.Fragment>
      ),
    }));
  } else {
    columns = voters
      .slice()
      .sort((a, b) => a.average - b.average)
      .map((v) => ({
        key: v.voter,
        axis: `#${v.voter}`,
        tip: `Voter #${v.voter}: average ${v.average.toFixed(2)}, lowest ${
          v.low
        }, highest ${v.high}`,
        mark: (
          <div className='rs-range'>
            <u
              style={{ bottom: height(v.low), height: height(v.high - v.low) }}
            />
            <i style={{ bottom: height(v.average) }} />
          </div>
        ),
      }));
  }
  const scaled = view === 'voter' ? ' rs-scaled' : '';

  return (
    <section className='hm-card'>
      <h2>Voting stats</h2>
      <div className='rs-views'>
        {[
          ['spread', 'Rating spread'],
          ['voter', 'By voter'],
        ].map(([key, label]) => (
          <button
            type='button'
            key={key}
            className='rs-btn'
            aria-pressed={view === key}
            onClick={() => {
              setView(key);
              setTip('');
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <p className='rs-hint'>{VIEWS[view]}</p>
      {/* many voters scroll sideways instead of being squeezed together */}
      <div className='rs-scroll'>
        <div style={{ minWidth: `${columns.length * 22}px` }}>
          <div className={`rs-chart${scaled}`}>
            {scaled
              ? SCALE.map((stars) => (
                  <div
                    key={`scale-${stars}`}
                    className='rs-grid'
                    style={{ bottom: `calc((100% - 18px) * ${stars / 5})` }}
                  >
                    <em>{stars}</em>
                  </div>
                ))
              : null}
            {columns.map((column) => (
              <div
                key={column.key}
                className='rs-col'
                tabIndex='0'
                aria-label={column.tip}
                onMouseEnter={() => setTip(column.tip)}
                onFocus={() => setTip(column.tip)}
                onClick={() => setTip(column.tip)}
              >
                {column.mark}
              </div>
            ))}
          </div>
          <div className={`rs-axis${scaled}`}>
            {columns.map((column) => (
              <span key={column.key}>{column.axis}</span>
            ))}
          </div>
        </div>
      </div>
      <div className='rs-tip' aria-live='polite'>
        {tip}
      </div>
    </section>
  );
}
