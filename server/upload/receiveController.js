const { Storage } = require('@google-cloud/storage');
const mongoose = require('mongoose');

var storage = new Storage();

const BUCKET = 'mindful-pillar-284616.appspot.com';
// the Submit page states the same limit
const MAX_BYTES = 105 * 1024 * 1024;
const MAX_NAME = 200;

// Storage enforces these, so the upload has to send them exactly as signed.
// Any header added here must also be allowed in cors.json on the bucket.
const LIMITS = {
  'x-goog-content-length-range': `0,${MAX_BYTES}`,
  'x-goog-if-generation-match': '0', // only if the file doesn't exist yet
};
const CONTENT_TYPE = 'application/octet-stream';

// a plain .zip file name: no folders and no control characters
const isZipName = (name) =>
  typeof name === 'string' &&
  name.length <= MAX_NAME &&
  /^[^/\\\u0000-\u001f\u007f]+\.zip$/i.test(name);

const getSignedUploadUrl = async function (filename) {
  const options = {
    version: 'v4',
    action: 'write',
    expires: Date.now() + 10 * 60 * 1000, // 10 minutes
    contentType: CONTENT_TYPE,
    extensionHeaders: LIMITS,
  };
  const date = new Date();
  const contestId =
    date.getFullYear().toString() +
    (date.getMonth() > 8 ? '' : '0') +
    (date.getMonth() + 1).toString();
  const [url] = await storage
    .bucket(BUCKET)
    .file(`upload/${contestId}/${filename}`)
    .getSignedUrl(options);
  return url;
};

const submissionsOpen = async function () {
  // so the page can be tried at any time with `npm run dev`
  if (process.env.NODE_ENV === 'development') return true;
  const now = new Date();
  const contest = await mongoose
    .model('Contests')
    .findOne({ startdate: { $lte: now }, duedate: { $gte: now } });
  return !!contest;
};

// responds with where to PUT the zip, and the headers to send with it
exports.processUpload = async function (req, res) {
  const { filename } = req.query;
  try {
    if (!isZipName(filename))
      return res.status(400).send('A .zip file name is required.');
    if (!(await submissionsOpen()))
      return res.status(403).send('Submissions are closed.');
    const url = await getSignedUploadUrl(filename);
    return res.status(200).json({
      url,
      headers: { 'Content-Type': CONTENT_TYPE, ...LIMITS },
    });
  } catch (err) {
    console.log(err);
    return res.status(500).send("Couldn't start the upload.");
  }
};
