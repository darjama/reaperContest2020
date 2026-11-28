import * as React from 'react';
import { pad } from '../Vote/voteHelpers.js';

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
  const columns = [
    { key: 'place', label: 'Ranking' },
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
  if (hasRatings) columns.push({ key: 'average', label: 'Rating' });
  columns.push(
    { key: 'dynamicRange', label: 'DR', className: 'rs-extra' },
    { key: 'trackCount', label: 'Tracks', className: 'rs-extra' }
  );

  const cell = (mix, key) => {
    if (key === 'mixnum') return pad(mix.mixnum);
    if (key === 'average')
      return mix.average === null ? '–' : mix.average.toFixed(2);
    return mix[key] === null ? '–' : mix[key];
  };

  return (
    <section className='hm-card'>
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
            </tr>
          </thead>
          <tbody>
            {mixes.map((mix) => {
              const active = mix.mixnum === current && playing;
              return (
                <tr
                  key={mix.mixnum}
                  className={mix.mixnum === current ? 'rs-on' : ''}
                >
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
                </tr>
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
        <span className='rs-extra'>DR is dynamic range. </span>
        Select a column heading to sort.
      </p>
    </section>
  );
}
