
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

async function connectDB() {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error('MONGO_URI is missing from your server/.env file');
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri);

  console.log('[db] Connected to MongoDB Atlas');

  // Load all Mongoose models
  const modelsDirectory = path.join(__dirname, '../models');

  const modelFiles = fs.readdirSync(modelsDirectory)
    .filter(file => file.endsWith('.js'));

  for (const file of modelFiles) {
    require(path.join(modelsDirectory, file));
  }

  // Create collections defined by the models
  for (const model of Object.values(mongoose.models)) {
    await model.createCollection();
    console.log(`[db] Collection ready: ${model.collection.collectionName}`);
  }

  console.log('[db] All model collections are ready');
}

module.exports = { connectDB };