<script type="text/plain">
const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('./models/User');

dotenv.config();
const app = express();
app.use(express.json());
app.use(cors());

mongoose.connect(process.env.MONGODB_URI);

function generateReferral() {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

app.post('/register', async (req, res) => {
  try {
    const { email, password, invitedBy } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      email,
      password: hashedPassword,
      invitedBy: invitedBy || null,
      referralCode: generateReferral()
    });

    if (invitedBy) {
      await User.findOneAndUpdate(
        { referralCode: invitedBy },
        { $inc: { invites: 1, balance: 5 } }
      );
    }

    res.json({ success: true, user });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.status(404).json({ error: 'User not found' });

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(401).json({ error: 'Invalid password' });

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ success: true, token, user });
});

app.get('/leaderboard', async (req, res) => {
  const users = await User.find().sort({ invites: -1 }).limit(10);
  res.json(users);
});

app.get('/admin/users', async (req, res) => {
  const users = await User.find();
  res.json(users);
});

app.listen(process.env.PORT || 3000, () => {
  console.log('Server running');
});
</script>