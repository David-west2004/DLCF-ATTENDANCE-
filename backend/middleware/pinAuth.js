export const verifyTeamPin = (req, res) => {
  const { pin } = req.body || {};
  const correctPin = process.env.TEAMS_PIN || '2026';

  if (String(pin ?? '') === String(correctPin)) {
    return res.json({ authorized: true });
  }
  return res.status(401).json({ authorized: false, error: 'Invalid Team PIN' });
};
