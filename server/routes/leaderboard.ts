import { Router } from 'express';
import { computeLeaderboardRanks, db } from '../db.ts';
import { calculateLevel } from '../../src/lib/logic.ts';
import { getTashkentWeekInfo } from '../../src/lib/winter.ts';
import { requireUserAuth, type AuthedRequest } from './middleware.ts';

const leaderboardRouter = Router();

leaderboardRouter.get('/weekly', requireUserAuth, (req: AuthedRequest, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 50)));
  const weekKey = String(req.query.week || getTashkentWeekInfo().weekStartKey);
  const state = db.getState();
  const lb = computeLeaderboardRanks(
    state.weeklyScores,
    state.users,
    weekKey,
    req.auth?.sub,
    limit
  );
  res.json({
    weekStartKey: weekKey,
    entries: lb.entries,
    userRank: lb.userRank,
    xpToNextRank: lb.xpToNextRank,
  });
});

leaderboardRouter.get('/all-time', requireUserAuth, (req: AuthedRequest, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 50)));
  const state = db.getState();
  const sorted = state.users
    .filter((u) => !u.isBanned)
    .sort((a, b) => b.xp - a.xp || a.createdAt.localeCompare(b.createdAt))
    .slice(0, limit)
    .map((u, idx) => ({
      id: u.id,
      name: u.name,
      avatar: u.avatar,
      weeklyXp: u.xp,
      totalXp: u.xp,
      level: calculateLevel(u.xp).level,
      rank: idx + 1,
      rankChange: 0,
      isUser: u.id === req.auth?.sub,
    }));

  res.json({ entries: sorted });
});

leaderboardRouter.get('/friends', requireUserAuth, (req: AuthedRequest, res) => {
  const state = db.getState();
  const userId = req.auth!.sub;
  const weekKey = getTashkentWeekInfo().weekStartKey;
  const friendIds = new Set<string>([userId]);

  for (const r of state.referrals) {
    if (r.referrerId === userId) friendIds.add(r.referredId);
    if (r.referredId === userId) friendIds.add(r.referrerId);
  }

  const lb = computeLeaderboardRanks(
    state.weeklyScores.filter((w) => friendIds.has(w.userId)),
    state.users,
    weekKey,
    userId,
    50
  );

  res.json({ entries: lb.entries });
});

export default leaderboardRouter;
