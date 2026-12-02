import mongoose from 'mongoose';

const scoreSchema = new mongoose.Schema(
  {
    // Identifiant généré côté client : garantit l'idempotence de la synchronisation (pas de doublons).
    clientId: { type: String, required: true, unique: true, index: true },
    player: { type: String, required: true, trim: true, maxlength: 24 },
    activity: {
      type: String,
      required: true,
      enum: ['quiz-france', 'quiz-uk', 'quiz-shared', 'memory', 'wordsearch', 'puzzle', 'guess'],
    },
    score: { type: Number, required: true, min: 0, max: 100000 },
    durationSec: { type: Number, min: 0, max: 7200, default: 0 },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
    playedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

scoreSchema.index({ activity: 1, score: -1 });

export default mongoose.model('Score', scoreSchema);
