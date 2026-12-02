import mongoose from 'mongoose';

let connected = false;

export const isDbConnected = () => connected && mongoose.connection.readyState === 1;

/**
 * Tente de se connecter à MongoDB sans jamais faire planter le serveur.
 * Si la base est indisponible, l'API reste utilisable avec un stockage mémoire
 * (voir services/scoreService.js) : le frontend est offline-first de toute façon.
 */
export async function connectDb(uri) {
  if (!uri) {
    console.warn('[db] MONGODB_URI absent : stockage mémoire utilisé.');
    return false;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
    connected = true;
    console.log('[db] MongoDB connecté');
    mongoose.connection.on('disconnected', () => {
      connected = false;
      console.warn('[db] MongoDB déconnecté');
    });
    mongoose.connection.on('connected', () => {
      connected = true;
    });
    return true;
  } catch (err) {
    console.warn(`[db] MongoDB indisponible (${err.message}) : stockage mémoire utilisé.`);
    return false;
  }
}
