export const pad = (n) => String(n).padStart(2, '0');

export const mixUri = (contestId, prefix, mixnum) =>
  `https://flac.reamixed.com/${contestId}/${prefix}${pad(mixnum)}.flac`;

export const shuffle = (list) =>
  list
    .map((item) => [Math.random(), item])
    .sort((a, b) => a[0] - b[0])
    .map(([, item]) => item);

// shuffles again if chance gave back the same order
export const reshuffle = (list) => {
  if (list.length < 2) return list.slice();
  let next = shuffle(list);
  while (next.every((item, i) => item === list[i])) next = shuffle(list);
  return next;
};

// moves id to just before, or just after, the target
export const moveItem = (list, id, target, after) => {
  if (id === target || !list.includes(id) || !list.includes(target))
    return list;
  const next = list.filter((item) => item !== id);
  next.splice(next.indexOf(target) + (after ? 1 : 0), 0, id);
  return next;
};

// Only ratings for mixes on this voter's ballot are sent, so one left on their
// own mix before they picked their name is dropped. Notes are all kept.
export const buildBallot = ({
  ratings,
  notes,
  eligible,
  includeNotes,
  contestId,
}) => {
  const sent = { contestId: Number(ratings.contestId || contestId) };
  eligible.forEach((mixnum) => {
    if (ratings[mixnum]) sent[mixnum] = ratings[mixnum];
  });
  return { ratings: sent, notes: includeNotes ? notes : {} };
};
