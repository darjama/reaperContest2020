import * as React from 'react';
import { pad } from './voteHelpers.js';

function Stars({ mixnum, value, locked, onRate }) {
  const rate = (e) => onRate(mixnum, Number(e.target.value));
  return (
    <React.Fragment>
      <span className={`vt-stars${locked ? ' vt-locked' : ''}`}>
        &#9733;&#9733;&#9733;&#9733;&#9733;
        <i style={{ width: `${value * 20}%` }}>
          &#9733;&#9733;&#9733;&#9733;&#9733;
        </i>
        <input
          type='range'
          min='0.5'
          max='5'
          step='0.5'
          value={value || 0.5}
          disabled={locked}
          aria-label={`Rating for mix ${mixnum}`}
          aria-valuetext={value ? `${value} stars` : 'Not rated'}
          onChange={rate}
          // picking half a star on an unrated mix doesn't change the slider
          onClick={(e) => {
            if (!value) rate(e);
          }}
        />
      </span>
      <span className='vt-score'>{value ? value.toFixed(1) : '–'}</span>
    </React.Fragment>
  );
}

export default function MixRow({
  mixnum,
  current,
  playing,
  locked,
  mine,
  rating,
  note,
  first,
  last,
  lift, // how far a dragged row has been carried, otherwise null
  over,
  noteOpen,
  onToggleNote,
  onPlay,
  onRate,
  onNote,
  onStep,
  drag,
}) {
  // focus only a note opened from its own button, not when all are shown
  const focusNote = React.useRef(false);
  const active = current && playing;
  const classes = [
    'vt-mix',
    current ? 'vt-on' : '',
    lift !== null ? 'vt-drag' : '',
    over ? 'vt-over' : '',
  ].join(' ');

  return (
    <li
      className={classes}
      data-mix={mixnum}
      style={lift !== null ? { transform: `translateY(${lift}px)` } : null}
    >
      <div className='vt-row'>
        <span className='vt-move'>
          {/* dragged by mouse or finger; arrow keys work too */}
          <button
            type='button'
            className='vt-grip'
            aria-label={`Reorder mix ${mixnum}. Use the up and down arrow keys`}
            title='Drag to reorder'
            disabled={locked}
            onPointerDown={(e) => drag.start(e, mixnum)}
            onPointerMove={drag.move}
            onPointerUp={drag.drop}
            onPointerCancel={drag.cancel}
            onKeyDown={(e) => {
              const direction = { ArrowUp: -1, ArrowDown: 1 }[e.key];
              if (!direction) return;
              e.preventDefault();
              if (direction < 0 ? !first : !last) onStep(mixnum, direction);
            }}
          >
            &#9776;
          </button>
          <span className='vt-arrows'>
            <button
              type='button'
              aria-label={`Move mix ${mixnum} up`}
              disabled={locked || first}
              onClick={() => onStep(mixnum, -1)}
            >
              &#9650;
            </button>
            <button
              type='button'
              aria-label={`Move mix ${mixnum} down`}
              disabled={locked || last}
              onClick={() => onStep(mixnum, 1)}
            >
              &#9660;
            </button>
          </span>
        </span>
        <button
          type='button'
          className='vt-play'
          aria-label={`${active ? 'Pause' : 'Play'} mix ${mixnum}`}
          disabled={locked}
          onClick={() => onPlay(mixnum)}
        >
          {active ? '❚❚' : '▶'}
        </button>
        <div className='vt-name'>
          Mix {pad(mixnum)}
          {active ? <small>Playing</small> : null}
        </div>
        {mine ? (
          <span className='vt-mine'>Your mix, not on your ballot</span>
        ) : (
          <Stars
            mixnum={mixnum}
            value={rating || 0}
            locked={locked}
            onRate={onRate}
          />
        )}
        <button
          type='button'
          className={`vt-notebtn${note ? ' vt-has' : ''}`}
          aria-expanded={noteOpen}
          onClick={() => {
            focusNote.current = !noteOpen;
            onToggleNote(mixnum);
          }}
        >
          {note ? 'Edit note' : 'Add note'}
        </button>
      </div>
      {noteOpen ? (
        <textarea
          rows='3'
          autoFocus={focusNote.current}
          autoComplete='off'
          aria-label={`Notes for mix ${mixnum}`}
          placeholder='What works? What would you change?'
          value={note || ''}
          onChange={(e) => onNote(mixnum, e.target.value)}
        />
      ) : null}
    </li>
  );
}
