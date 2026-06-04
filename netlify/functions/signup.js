import { Resend } from 'resend';

export async function handler(event) {
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: 'Method Not Allowed' };
    }

    try {
        const { email, firstName, lastName } = JSON.parse(event.body || '{}');

        if (!email || !firstName || !lastName) {
            return { statusCode: 400, body: JSON.stringify({ error: 'All fields are required.' }) };
        }

        // Initialize Resend (API key must be set in environment)
        const apiKey = process.env.RESEND_API_KEY;
        if (!apiKey) {
            console.error('Missing RESEND_API_KEY');
            return { statusCode: 500, body: JSON.stringify({ error: 'Server misconfiguration: missing RESEND_API_KEY' }) };
        }

        const resend = new Resend(apiKey);
        const AUDIENCE_ID = process.env.RESEND_AUDIENCE_ID;

        console.log(`Processing signup for: ${email}`);

        // 1️⃣ Add Contact to Audience / Segment (if AUDIENCE_ID provided)
        let contactData = null;
        if (AUDIENCE_ID) {
            try {
                const resp = await resend.contacts.create({
                    email,
                    firstName,
                    lastName,
                    unsubscribed: false,
                    audience: AUDIENCE_ID,
                });
                contactData = resp;
                console.log('✅ Contact added:', contactData);
            } catch (contactErr) {
                console.error('Contact creation error:', contactErr);
                return {
                    statusCode: 500,
                    body: JSON.stringify({ error: contactErr.message || String(contactErr), details: contactErr.stack || null }),
                };
            }
        }

        // 2️⃣ Send Welcome Email
        try {
            const emailResp = await resend.emails.send({
                from: 'LOCA <welcome@vlonevli.ir>',
                to: [email],
                subject: 'Welcome to LOCA!',
                html: `<strong>Hi ${firstName},</strong><br>You signed up successfully! Welcome to LOCA.`,
            });
            console.log('📧 Email sent:', emailResp);

            return {
                statusCode: 200,
                body: JSON.stringify({ success: true, emailData: emailResp, contactData }),
            };
        } catch (emailErr) {
            console.error('Email sending error:', emailErr);
            return {
                statusCode: 500,
                body: JSON.stringify({ error: emailErr.message || String(emailErr), details: emailErr.stack || null }),
            };
        }

    } catch (err) {
        console.error('Function error:', err);
        return { statusCode: 500, body: JSON.stringify({ error: err.message || String(err), details: err.stack || null }) };
    }
}
