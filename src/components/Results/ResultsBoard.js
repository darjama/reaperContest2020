import * as React from 'react';
import Standings, { nextSort } from './Standings.js';
import Comments from './Comments.js';
import VoteStats from './VoteStats.js';
import PlayerBar from '../common/PlayerBar.js';
import { podium, sortMixes } from './resultsData.js';
import { mixUri, pad } from '../Vote/voteHelpers.js';

const PLACES = { 1: 'Winner', 2: '2nd place', 3: '3rd place' };

function Podium({ groups, hasRatings, onPlay }) {
  return (
    <div className='rs-podium'>
      {groups.map(({ place, mixes }) => (
        <div key={place} className={`rs-place rs-p${place}`}>
          <div className='rs-medal'>
            {place === 1 && mixes.length > 1 ? 'Winners' : PLACES[place]}
          </div>
          {mixes.map((mix) => (
            <div key={mix.mixnum}>
              <div className='rs-who'>
                {mix.contestant || `Mix ${pad(mix.mixnum)}`}
              </div>
              <div className='rs-meta'>
                Mix {pad(mix.mixnum)} ·{' '}
                {hasRatings
                  ? `${mix.average.toFixed(2)} average`
                  : `${mix.total} points`}
              </div>
              <button
                type='button'
                className='rs-btn'
                onClick={() => onPlay(mix.mixnum)}
              >
                ▶ Listen
              </button>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Downloads({ details }) {
  const base = `https://flac.reamixed.com/${details.contestid}/${details.contestid}`;
  const { rawuri } = details;
  return (
    <section className='hm-card'>
      <h2>Downloads</h2>
      <div className='rs-downloads'>
        <a className='rs-btn' href={`${base}flacs.zip`} download>
          All mixes
        </a>
        <a className='rs-btn' href={`${base}projects.zip`} download>
          All project files
        </a>
        {rawuri ? (
          <a
            className='rs-btn'
            href={rawuri}
            target={rawuri.slice(-4) === '.zip' ? '_self' : '_blank'}
            rel='noopener noreferrer'
            download
          >
            Original tracks
          </a>
        ) : null}
      </div>
    </section>
  );
}

// One contest's results. `latest` adds the congratulations for the newest one.
export default function ResultsBoard({ details, summary, latest }) {
  const [sort, setSort] = React.useState({ column: 'place', direction: 1 });
  const [current, setCurrent] = React.useState(null);
  const [playing, setPlaying] = React.useState(false);

  const { mixes, comments, voters, hasRatings, hasPoints, voteCount } = summary;
  const groups = podium(summary);
  // the standings are also the play order
  const ordered = sortMixes(mixes, sort.column, sort.direction);

  const numbers = ordered.map((mix) => mix.mixnum);
  const currentNum = numbers.includes(current) ? current : numbers[0];
  const position = numbers.indexOf(currentNum);
  const mix = ordered[position];
  const track = mix && {
    mixnum: mix.mixnum,
    uri: mixUri(
      mix.contestid || details.contestid,
      details.prefix,
      mix.mixnum
    ),
    offset: mix.offset,
    normalize: mix.normalize,
    label: [`Mix ${pad(mix.mixnum)}`, mix.contestant]
      .filter(Boolean)
      .join(' · '),
  };

  const goTo = (index) =>
    setCurrent(numbers[(index + numbers.length) % numbers.length]);

  const play = (mixnum) => {
    if (mixnum === currentNum) setPlaying(!playing);
    else {
      setCurrent(mixnum);
      setPlaying(true);
    }
  };

  const changeSort = (column) => {
    // keep the same mix loaded once they've started listening
    if (playing || current !== null) setCurrent(currentNum);
    setSort(nextSort(sort, column));
  };

  const winners = groups.length ? groups[0].mixes.length : 0;

  return (
    <React.Fragment>
      <div className='hm-wrap rs-layout'>
        <Podium groups={groups} hasRatings={hasRatings} onPlay={play} />
        {latest && winners ? (
          <p className='rs-congrats'>
            Congratulations! The {winners > 1 ? 'winners get' : 'winner gets'}{' '}
            to help pick the song for next month's contest, not to mention the
            love and adoration of their peers. Thanks to all who took part,
            including the{' '}
            {voteCount === 1
              ? '1 person who voted'
              : `${voteCount} people who voted`}
            .
          </p>
        ) : null}
        {!voteCount ? (
          <p className='rs-congrats'>No votes were cast in this contest.</p>
        ) : null}
        <Standings
          mixes={ordered}
          hasRatings={hasRatings}
          hasPoints={hasPoints}
          sort={sort}
          onSort={changeSort}
          current={current === null && !playing ? null : currentNum}
          playing={playing}
          onPlay={play}
        />
        <Downloads details={details} />
        <div className={`rs-two${voters.length ? '' : ' rs-single'}`}>
          <Comments comments={comments} mixes={mixes} />
          {voters.length ? <VoteStats voters={voters} /> : null}
        </div>
      </div>
      <PlayerBar
        track={track}
        markers={details.markers || []}
        locked={!track}
        playing={playing}
        setPlaying={setPlaying}
        onPrev={() => goTo(position - 1)}
        onNext={() => goTo(position + 1)}
        onFinished={() => {
          if (position < numbers.length - 1) goTo(position + 1);
          else setPlaying(false);
        }}
      />
    </React.Fragment>
  );
}
