const mongoose = require('mongoose'),
DlLogs = mongoose.model('DlLogs');

exports.addLog = function(req, res) {
  const newRecord = new DlLogs();
  newRecord.ipaddr = req.headers['x-forwarded-for'] ||
  req.connection.remoteAddress ||
  req.socket.remoteAddress ||
  (req.connection.socket ? req.connection.socket.remoteAddress : null);
  newRecord.timestamp = new Date();
  newRecord.save({},function(err, confirmation) {
    if (err)
      res.send(err);
    res.json(confirmation);
  });
};