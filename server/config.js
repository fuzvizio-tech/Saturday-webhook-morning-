import dotenv from 'dotenv';
dotenv.config();

export const CONFIG = {
  MODE: process.env.MODE?.toLowerCase() === 'live' ? 'live' : 'paper', // default paper
  PORT: process.env.PORT || 3000,
  PASS_PHRASE: process.env.PASS_PHRASE || '',

  // Paper trading
  STARTING_BALANCE: Number(process.env.STARTING_BALANCE || 10000),

  // Live (optional)
  COINBASE_API_KEY: process.env.COINBASE_API_KEY || '',
  COINBASE_API_SECRET: process.env.COINBASE_API_SECRET || '',
  COINBASE_API_PASSPHRASE: process.env.COINBASE_API_PASSPHRASE || '',
};
