const { ImapFlow } = require('imapflow');
const { simpleParser } = require('mailparser');
const db = require('./database');

const IMAP_USER = process.env.IMAP_USER || 'your-email@gmail.com';
const IMAP_PASS = process.env.IMAP_PASS || 'your-app-password';

const client = new ImapFlow({
    host: 'imap.gmail.com',
    port: 993,
    secure: true,
    auth: {
        user: IMAP_USER,
        pass: IMAP_PASS
    },
    logger: false
});

async function processMessage(msg) {
    try {
        const parsed = await simpleParser(msg.source);
        
        // Use text or fallback
        let text = parsed.text || parsed.html || '';
        // Normalize smart quotes and non-breaking spaces (common Gmail rich text issues)
        text = text.replace(/[“”]/g, '"').replace(/\u00A0/g, ' ').replace(/&quot;/g, '"');
        
        // Remove all literal control characters (newlines, tabs) which break JSON.parse if inside a string
        text = text.replace(/[\x00-\x1F]/g, ' ');

        // Extract JSON block that contains a date and main_topic
        const jsonMatch = text.match(/\{[\s\S]*"main_topic"[\s\S]*\}/);
        
        if (jsonMatch) {
            try {
                const jsonStr = jsonMatch[0];
                const data = JSON.parse(jsonStr);
                if (data.date && data.main_topic && data.exam_name) {
                    console.log(`[EmailSync] Found valid daily update for ${data.date} - ${data.exam_name}`);
                    
                    db.run(`
                        INSERT INTO daily_updates (date, exam_name, content)
                        VALUES (?, ?, ?)
                        ON CONFLICT(date, exam_name) DO UPDATE SET content = excluded.content, created_at = CURRENT_TIMESTAMP
                    `, [data.date, data.exam_name, JSON.stringify(data)], (err) => {
                        if (err && (err.message.includes('no column named exam_name') || err.message.includes('ON CONFLICT clause does not match'))) {
                            db.run(`
                                INSERT INTO daily_updates (date, content)
                                VALUES (?, ?)
                                ON CONFLICT(date) DO UPDATE SET content = excluded.content, created_at = CURRENT_TIMESTAMP
                            `, [data.date, JSON.stringify(data)], (err2) => {
                                if (err2) console.error('[EmailSync] DB Error:', err2.message);
                                else console.log('[EmailSync] Successfully saved daily update (legacy date-only schema).');
                            });
                        } else if (err) {
                            console.error('[EmailSync] DB Error:', err.message);
                        } else {
                            console.log('[EmailSync] Successfully saved daily update.');
                        }
                    });
                }
            } catch(e) {
                console.error('[EmailSync] Failed to parse JSON block:', e.message);
                console.log('[EmailSync] Attempted to parse string:', jsonMatch[0].substring(0, 200) + '...');
            }
        }
    } catch(e) {
        console.error('[EmailSync] Error processing message:', e.message);
    }
}

async function fetchUnreadEmails() {
    try {
        let lock = await client.getMailboxLock('INBOX');
        try {
            const allowedSender = (process.env.IMAP_ALLOWED_SENDER || '').trim();
            console.log(`[EmailSync] Checking for recent emails${allowedSender ? ` from ${allowedSender}` : ''}...`);
            const twoDaysAgo = new Date();
            twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
            const searchQuery = allowedSender ? { since: twoDaysAgo, from: allowedSender } : { since: twoDaysAgo };
            
            for await (let message of client.fetch(searchQuery, { source: true, uid: true })) {
                await processMessage(message);
                await client.messageFlagsAdd({ uid: message.uid }, ['\\Seen']);
            }
        } finally {
            lock.release();
        }
    } catch (err) {
        console.error('[EmailSync] Fetch error:', err.message);
    }
}

async function startDaemon() {
    if (process.env.DISABLE_UNMOCKED_EMAIL_SYNC === 'true') {
        console.log('[EmailSync] Disabled via DISABLE_UNMOCKED_EMAIL_SYNC.');
        return;
    }
    if (!IMAP_USER || !IMAP_PASS || IMAP_USER.includes('your-') || IMAP_PASS.includes('your-')) {
        console.log('[EmailSync] Missing IMAP_USER/IMAP_PASS environment variables. Skipping daemon.');
        return;
    }

    client.on('error', (err) => {
        console.error('[EmailSync] IMAP client error:', err?.message || err);
    });
    
    try {
        await client.connect();
        console.log('[EmailSync] Connected to IMAP server.');
        
        await fetchUnreadEmails();
        
        // Polling fallback every 30 mins
        setInterval(() => {
            fetchUnreadEmails();
        }, 30 * 60 * 1000);
        
        // IDLE notification
        client.on('exists', () => {
             console.log('[EmailSync] New email detected via IDLE!');
             fetchUnreadEmails();
        });

    } catch(err) {
        console.error('[EmailSync] Connection error:', err.message);
        setTimeout(startDaemon, 5 * 60 * 1000); // retry
    }
}

module.exports = { startDaemon };
