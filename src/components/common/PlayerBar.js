import * as React from 'react';
import { pad } from '../Vote/voteHelpers.js';
import '../../css/playerBar.css';

const mmss = (seconds) => {
  const whole = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(whole / 60)}:${pad(whole % 60)}`;
};

// The audio element and its controls. `track` is {mixnum, uri, offset,
// normalize, label}; `markers` are the song sections as {name, time}.
export default function PlayerBar({
  track,
  markers,
  locked,
  playing,
  setPlaying,
  onPrev,
  onNext,
  onFinished,
}) {
  const audio = React.useRef(null);
  const [time, setTime] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  const [normalize, setNormalize] = React.useState(true);
  const [from, setFrom] = React.useState(0);
  const [to, setTo] = React.useState(null); // null plays to the end
  const [problem, setProblem] = React.useState('');

  const uri = track ? track.uri : undefined;
  const offset = (track && track.offset) || 0;
  const songEnd = markers.length ? markers[markers.length - 1].time : null;
  // section times refer to the song, so each mix is shifted by its offset
  const startAt = from > 0 ? Math.max(0, from - offset) : 0;
  const stopAt = to !== null && to !== songEnd ? to - offset : null;

  React.useEffect(() => {
    setTime(0);
    setDuration(0);
    setProblem('');
  }, [uri]);

  React.useEffect(() => {
    if (!playing) audio.current.pause();
    else {
      setProblem('');
      const started = audio.current.play();
      if (started)
        started.catch((err) => {
          // switching mixes interrupts the previous request, which is fine
          if (err.name === 'AbortError') return;
          console.log(err);
          setProblem(err.name);
          setPlaying(false);
        });
    }
  }, [playing, uri]);

  React.useEffect(() => {
    const gain = track ? Number(track.normalize) : 0;
    audio.current.volume = normalize && gain < 0 ? Math.pow(10, gain / 20) : 1;
  }, [normalize, uri]);

  const seek = (seconds) => {
    const next = Math.min(Math.max(0, seconds), duration || 0);
    audio.current.currentTime = next;
    setTime(next);
  };

  const finish = () => {
    audio.current.currentTime = startAt;
    onFinished();
  };

  const timeUpdate = () => {
    const now = audio.current.currentTime;
    setTime(now);
    if (playing && stopAt !== null && now >= stopAt) finish();
  };

  return (
    <div className='pb-player'>
      <audio
        ref={audio}
        src={uri}
        preload={locked ? 'none' : 'metadata'}
        onLoadedMetadata={() => {
          setDuration(audio.current.duration);
          audio.current.currentTime = startAt;
        }}
        onTimeUpdate={timeUpdate}
        onEnded={finish}
        onError={() => {
          // MediaError codes: 2 network, 3 decoding, 4 missing or unsupported
          const { error } = audio.current;
          setProblem(`error ${error ? error.code : 'unknown'}`);
          setPlaying(false);
        }}
      />
      <div className='hm-wrap pb-controls'>
        {problem && track && !locked ? (
          <div className='pb-problem' role='alert'>
            Couldn't play this mix ({problem}).{' '}
            <a href={track.uri} target='_blank' rel='noopener noreferrer'>
              Open the file
            </a>
          </div>
        ) : null}
        <div className='pb-now'>
          {track ? track.label || `Mix ${pad(track.mixnum)}` : ''}
        </div>
        <div className='pb-buttons'>
          <button
            type='button'
            aria-label='Previous mix'
            disabled={locked}
            onClick={onPrev}
          >
            &#9198;
          </button>
          <button
            type='button'
            aria-label='Back 10 seconds'
            disabled={locked}
            onClick={() => seek(time - 10)}
          >
            &minus;10
          </button>
          <button
            type='button'
            className='pb-main'
            aria-label={playing ? 'Pause' : 'Play'}
            disabled={locked}
            onClick={() => setPlaying(!playing)}
          >
            {playing ? '❚❚' : '▶'}
          </button>
          <button
            type='button'
            aria-label='Forward 10 seconds'
            disabled={locked}
            onClick={() => seek(time + 10)}
          >
            +10
          </button>
          <button
            type='button'
            aria-label='Next mix'
            disabled={locked}
            onClick={onNext}
          >
            &#9197;
          </button>
        </div>
        <div className='pb-seek'>
          <span>{mmss(time)}</span>
          <input
            type='range'
            aria-label='Position'
            min='0'
            max={duration || 0}
            step='0.1'
            value={time}
            disabled={locked}
            onChange={(e) => seek(Number(e.target.value))}
          />
          <span>{mmss(duration)}</span>
        </div>
        <div className='pb-options'>
          {markers.length ? (
            <React.Fragment>
              <label>
                From
                <select
                  value={from}
                  disabled={locked}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setFrom(next);
                    seek(next > 0 ? next - offset : 0);
                  }}
                >
                  {markers
                    .filter((m) => m.time < (to === null ? songEnd : to))
                    .map((m) => (
                      <option key={m.name} value={m.time}>
                        {m.name} {mmss(m.time)}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                To
                <select
                  value={to === null ? songEnd : to}
                  disabled={locked}
                  onChange={(e) => setTo(Number(e.target.value))}
                >
                  {markers
                    .filter((m) => m.time > from)
                    .map((m) => (
                      <option key={m.name} value={m.time}>
                        {m.name} {mmss(m.time)}
                      </option>
                    ))}
                </select>
              </label>
            </React.Fragment>
          ) : null}
          <label>
            <input
              type='checkbox'
              checked={normalize}
              disabled={locked}
              onChange={() => setNormalize(!normalize)}
            />{' '}
            Normalize loudness
          </label>
        </div>
      </div>
    </div>
  );
}
