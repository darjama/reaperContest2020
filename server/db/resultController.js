const keyBy  = require('lodash').keyBy;

const mongoose = require('mongoose'),
  Vote = mongoose.model('Votes'),
  Contest = mongoose.model('Contests');

// Anyone can call this, so nothing that identifies a voter is sent.
// Never add voter, ipaddr or time.
const PUBLIC_FIELDS = 'ratings notes first second third -_id';

// Votes stay private until the contest's results date.
exports.results = function (req, res) {
  const contestid = Number(req.params.contestid);
  const failed = (err) => {
    console.log(err);
    res.status(500).send("Couldn't load the results.");
  };
  const unpublished = () =>
    res.status(403).send("These results haven't been published.");
  if (!Number.isInteger(contestid)) return unpublished();

  // older contests may only record their month and year
  const byDate = {
    year: Math.floor(contestid / 100),
    month: contestid % 100,
  };
  Contest.findOne(
    { $or: [{ contestid }, byDate] },
    'resultdate',
    function (err, contest) {
      if (err) return failed(err);
      const published = contest && contest.resultdate;
      if (!published || !(new Date(published) <= new Date()))
        return unpublished();
      Vote.find({ contestid }, PUBLIC_FIELDS, function (err, votes) {
        if (err) return failed(err);
        res.json(votes);
      });
    }
  );
};

exports.resultsRaw = async function (contestid) {
  const votes = await Vote.find({ contestid }).lean();
  const newVotes = [...votes].map((vote) => {
    const newVote = { ...vote };
    newVote.ratings = Object.entries(vote.ratings).map(([key, value]) => ({
      entryid: key,
      rating: value,
    }));
    if (vote.notes) {
      newVote.notes = JSON.stringify(vote.notes);
    }
    return newVote;
  });

  return newVotes;
};
