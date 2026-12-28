import mongoose from 'mongoose';
import {initExpenseCategorizer} from '../service/expenseCategorizer.js';

const mongoDB = async () => {
  try {
    const uri = process.env.USE_LOCAL_DB === 'true'
      ? (process.env.LOCAL_MONGO_URI || 'mongodb://127.0.0.1:27017/fairfare_dev')
      : process.env.MONGO_URI;
    if (!uri) throw new Error('MONGO_URI is not set and USE_LOCAL_DB is not true');
    const conn = await mongoose.connect(uri)

    console.log(`✅ Connected to MongoDB: ${conn.connection.name}`);

  } catch (error) {
    console.error("❌ MongoDB connection error:", error.message);
  }
};


export default mongoDB;
