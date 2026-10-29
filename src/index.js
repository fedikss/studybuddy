'use strict';

const { createServer } = require('./server');

const port = Number(process.env.PORT || 3000);
createServer().listen(port, () => {
  process.stdout.write(`StudyBuddy API слушает порт ${port}\n`);
});
