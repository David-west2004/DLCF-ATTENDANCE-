export const verifyTeamPin = (req, res) => {
  const { pin } = req.body;
  const correctPin = process.env.TEAMS_PIN || '2026';

  if (pin === correctPin) {
    return res.json({ authorized: true });
  }
  return res.status(401).json({ authorized: false, error: 'Invalid Team PIN' });
};