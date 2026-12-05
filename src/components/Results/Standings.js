import * as React from 'react';
import { pad } from '../Vote/voteHelpers.js';
import useNavHeight from '../common/useNavHeight.js';

// columns sorted low to high on the first click; the rest start high
const ASCENDING_FIRST = ['place', 'mixnum', 'contestant'];

export const nextSort = (sort, column) =>
  sort.column === column
    ? { column, direction: -sort.direction }
    : { column, direction: ASCENDING_FIRST.includes(column) ? 1 : -1 };

export default function Standings({
  mixes,
  hasRatings,
  hasPoints,
  sort,
  onSort,
  current,
  playing,
  onPlay,
}) {
  const navHeight = useNavHeight();
  // narrow screens drop the extra columns, and show them a mix at a time
  const [details, setDetails] = React.useState(null);
  const columns = [
    { key: 'place', label: 'Rank', className: 'rs-rank' },
    { key: 'mixnum', label: 'Mix' },
    { key: 'contestant', label: 'Mixer', className: 'rs-name' },
  ];
  if (hasPoints)
    columns.push(
      { key: 'first', label: '1st' },
      { key: 'second', label: '2nd' },
      { key: 'third', label: '3rd' },
      { key: 'total', label: 'Points' }
    );
  if (hasRatings)
    columns.push(
      { key: 'average', label: 'Rating' },
      { key: 'deviation', label: 'Std dev', className: 'rs-extra' }
    );
  columns.push(
    { key: 'dynamicRange', label: 'Dyn Range', className: 'rs-extra' },
    { key: 'trackCount', label: 'Tracks', className: 'rs-extra' }
  );

  const extras = columns.filter(({ className }) => className === 'rs-extra');
  // play and info buttons, plus the columns that stay
  const detailSpan = columns.length - extras.length + 2;
  const fullNames = { dynamicRange: 'Dynamic range' };

  const cell = (mix, key) => {
    if (key === 'mixnum') return pad(mix.mixnum);
    if (key === 'average' || key === 'deviation')
      return mix[key] === null ? '–' : mix[key].toFixed(2);
    return mix[key] === null ? '–' : mix[key];
  };

  return (
    <section
      className='hm-card rs-standings'
      style={{ '--nav-height': `${navHeight}px` }}
    >
      <h2>Standings</h2>
      <div className='rs-scroll'>
        <table>
          <thead>
            <tr>
              <th aria-label='Play' />
              {columns.map(({ key, label, className }) => {
                const sorted = sort.column === key;
                return (
                  <th
                    key={key}
                    className={className}
                    aria-sort={
                      sorted
                        ? sort.direction > 0
                          ? 'ascending'
                          : 'descending'
                        : undefined
                    }
                  >
                    <button type='button' onClick={() => onSort(key)}>
                      {label}
                      {sorted ? (sort.direction > 0 ? ' ▲' : ' ▼') : ''}
                    </button>
                  </th>
                );
              })}
              <th className='rs-info' aria-label='More info' />
            </tr>
          </thead>
          <tbody>
            {mixes.map((mix) => {
              const active = mix.mixnum === current && playing;
              const open = mix.mixnum === details;
              const on = mix.mixnum === current ? 'rs-on' : '';
              return (
                <React.Fragment key={mix.mixnum}>
                  <tr className={open ? `rs-open ${on}` : on}>
                    <td>
                      <button
                        type='button'
                        className='rs-play'
                        aria-label={`${active ? 'Pause' : 'Play'} mix ${
                          mix.mixnum
                        }`}
                        onClick={() => onPlay(mix.mixnum)}
                      >
                        {active ? '❚❚' : '▶'}
                      </button>
                    </td>
                    {columns.map(({ key, className }) => (
                      <td key={key} className={className}>
                        {cell(mix, key)}
                      </td>
                    ))}
                    <td className='rs-info'>
                      <button
                        type='button'
                        aria-label={`More info on mix ${mix.mixnum}`}
                        aria-expanded={open}
                        onClick={() => setDetails(open ? null : mix.mixnum)}
                      >
                        i
                      </button>
                    </td>
                  </tr>
                  {open ? (
                    <tr className={`rs-detail ${on}`}>
                      <td colSpan={detailSpan}>
                        <dl>
                          {extras.map(({ key, label }) => (
                            <div key={key}>
                              <dt>{fullNames[key] || label}</dt>
                              <dd>{cell(mix, key)}</dd>
                            </div>
                          ))}
                        </dl>
                      </td>
                    </tr>
                  ) : null}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className='rs-hint'>
        {hasRatings ? 'Ratings are in half stars, from half a star to 5. ' : ''}
        {hasPoints
          ? '1st place votes are worth 3 points, 2nd place 2 points and 3rd place 1 point. '
          : ''}
        Select a column heading to sort.
      </p>
    </section>
  );
}
