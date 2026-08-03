const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const config = require('./config');
const chatRoutes = require('./routes/chat');

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/api', chatRoutes);

app.listen(config.port, () => {
  console.log(`Chatbot running at http://localhost:${config.port}`);
});
