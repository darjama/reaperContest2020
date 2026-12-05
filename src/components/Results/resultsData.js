// Turns the raw entries and votes of a contest into what the Results page shows.

const POINTS = { first: 3, second: 2, third: 1 };

// entries that were never given a mix number aren't part of the contest
const numbered = (entries) => entries.filter((entry) => entry.mixnum > 0);

const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;

// of the ratings actually cast, so one rating alone has no spread to report
const deviation = (values) => {
  if (values.length < 2) return null;
  const middle = mean(values);
  return Math.sqrt(mean(values.map((value) => (value - middle) ** 2)));
};

const optional = (value) => {
  const number = Number((value && value.$numberDecimal) || value);
  return number > 0 ? number : null;
};

export const summarize = (entries, votes) => {
  const byNumber = new Map();
  numbered(entries).forEach((entry) => {
    byNumber.set(entry.mixnum, {
      mixnum: entry.mixnum,
      contestant: entry.contestant || '',
      contestid: entry.contestid,
      offset: entry.offset || 0,
      normalize: entry.normalize || 0,
      dynamicRange: optional(entry.dynamicRange),
      trackCount: optional(entry.trackCount),
      first: 0,
      second: 0,
      third: 0,
      total: 0,
      ratings: [],
    });
  });

  const comments = [];
  const voters = [];
  let hasPoints = false;

  votes.forEach((vote, index) => {
    const voter = index + 1;
    Object.keys(POINTS).forEach((place) => {
      const mix = byNumber.get(Number(vote[place]));
      if (!mix) return;
      hasPoints = true;
      mix[place] += 1;
      mix.total += POINTS[place];
    });

    const given = [];
    Object.entries(vote.ratings || {}).forEach(([key, value]) => {
      const mix = byNumber.get(Number(key)); // skips the contestId key
      const rating = Number(value);
      if (!mix || !(rating > 0 && rating <= 5)) return;
      mix.ratings.push(rating);
      given.push(rating);
    });
    if (given.length)
      voters.push({
        voter,
        average: mean(given),
        low: Math.min(...given),
        high: Math.max(...given),
        ratings: given,
      });

    Object.entries(vote.notes || {}).forEach(([key, comment]) => {
      const mix = byNumber.get(Number(key));
      if (mix && typeof comment === 'string' && comment.trim())
        comments.push({ mixnum: mix.mixnum, voter, comment });
    });
  });

  const mixes = Array.from(byNumber.values()).map((mix) => ({
    ...mix,
    average: mix.ratings.length ? mean(mix.ratings) : null,
    deviation: deviation(mix.ratings),
  }));
  const hasRatings = voters.length > 0;

  // ratings decide the places; contests from before ratings used points
  const score = (mix) =>
    hasRatings
      ? mix.average === null
        ? -1
        : // compared as displayed, so equal-looking averages tie
          Number(mix.average.toFixed(2))
      : mix.total;
  const ranked = mixes
    .slice()
    .sort((a, b) => score(b) - score(a) || a.mixnum - b.mixnum);
  ranked.forEach((mix, i) => {
    mix.place =
      i && score(ranked[i - 1]) === score(mix) ? ranked[i - 1].place : i + 1;
  });

  return {
    mixes: ranked,
    comments,
    voters,
    hasRatings,
    hasPoints,
    voteCount: votes.length,
  };
};

// The mixes in the top three places, one group per place so ties share a card.
export const podium = ({ mixes, hasRatings, hasPoints }) => {
  if (!hasRatings && !hasPoints) return [];
  return [1, 2, 3]
    .map((place) => ({
      place,
      mixes: mixes.filter((mix) => mix.place === place),
    }))
    .filter((group) => group.mixes.length);
};

export const sortMixes = (mixes, column, direction) =>
  mixes.slice().sort((a, b) => {
    const x = a[column];
    const y = b[column];
    // blanks stay at the bottom whichever way the column is sorted
    if (x === null || y === null) return (x === null) - (y === null);
    const difference =
      typeof x === 'string'
        ? x.localeCompare(y, undefined, { sensitivity: 'base' })
        : x - y;
    return difference * direction || a.mixnum - b.mixnum;
  });
