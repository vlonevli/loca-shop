import express from 'express';
import { Resend } from 'resend';
import dotenv from 'dotenv';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve static files from project root so your `email-test` and other files are accessible
app.use(express.static(path.join(__dirname)));

app.post('/api/signup', async (req, res) => {
  const { email, firstName, lastName } = req.body || {};
  if (!email || !firstName || !lastName) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('Missing RESEND_API_KEY');
    return res.status(500).json({ error: 'Server misconfiguration: missing RESEND_API_KEY' });
  }

  const resend = new Resend(apiKey);
  const AUDIENCE_ID = process.env.RESEND_AUDIENCE_ID;

  try {
    let contactData = null;
    if (AUDIENCE_ID) {
      contactData = await resend.contacts.create({
        email,
        firstName,
        lastName,
        unsubscribed: false,
        audience: AUDIENCE_ID,
      });
      console.log('Contact added:', contactData);
    }

    const emailData = await resend.emails.send({
      from: 'LOCA <welcome@vlonevli.ir>',
      to: [email],
      subject: 'Welcome to LOCA!',
      html: `<strong>Hi ${firstName},</strong><br>You signed up successfully! Welcome to LOCA.`,
    });

    console.log('Email sent:', emailData);

    return res.json({ success: true, emailData, contactData });
  } catch (err) {
    console.error('Signup error:', err);
    return res.status(500).json({ error: err.message || String(err), details: err.stack || null });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
