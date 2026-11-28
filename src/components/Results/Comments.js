import * as React from 'react';
import { pad } from '../Vote/voteHelpers.js';

export default function Comments({ comments, mixes }) {
  const [mix, setMix] = React.useState('');
  const [voter, setVoter] = React.useState('');
  const [text, setText] = React.useState('');

  const names = new Map(mixes.map((m) => [m.mixnum, m.contestant]));
  const byNumber = mixes.slice().sort((a, b) => a.mixnum - b.mixnum);
  const voters = Array.from(new Set(comments.map((c) => c.voter)));
  const shown = comments.filter(
    (c) =>
      (!mix || String(c.mixnum) === mix) &&
      (!voter || String(c.voter) === voter) &&
      c.comment.toLowerCase().includes(text.toLowerCase())
  );

  return (
    <section className='hm-card'>
      <h2>Comments</h2>
      <div className='rs-filters'>
        <label>
          Mix
          <select value={mix} onChange={(e) => setMix(e.target.value)}>
            <option value=''>All mixes</option>
            {byNumber.map((m) => (
              <option key={m.mixnum} value={m.mixnum}>
                {pad(m.mixnum)} - {m.contestant}
              </option>
            ))}
          </select>
        </label>
        <label>
          Voter
          <select value={voter} onChange={(e) => setVoter(e.target.value)}>
            <option value=''>All voters</option>
            {voters.map((v) => (
              <option key={v} value={v}>
                Voter #{v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Search
          <input
            type='search'
            placeholder='Words in a comment'
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
      </div>
      <ul className='rs-comments'>
        {shown.map((c) => (
          <li key={`${c.mixnum}-${c.voter}`}>
            <small>
              Mix {pad(c.mixnum)} · {names.get(c.mixnum)} · from Voter #
              {c.voter}
            </small>
            {c.comment}
          </li>
        ))}
        {!shown.length ? (
          <li>
            {comments.length ? 'No comments match.' : 'No comments were left.'}
          </li>
        ) : null}
      </ul>
    </section>
  );
}
