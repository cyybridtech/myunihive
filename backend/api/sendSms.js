/**
 * Vynfy SMS Gateway Service for UniHive
 * Sends transactional SMS alerts (OTPs, welcome messages, booking passcodes, password resets)
 */

const https = require('https');
const http = require('http');

const VYNFY_API_KEY = process.env.VYNFY_API_KEY || '';
const VYNFY_SENDER_ID = process.env.VYNFY_SENDER_ID || 'Unihive';
const VYNFY_API_URL = process.env.VYNFY_API_URL || 'https://sms.vynfy.com/api/v1/send';

/**
 * Normalize Ghanaian or international phone numbers into E.164 format (+233XXXXXXXXX)
 */
function normalizeGhanaPhone(phone) {
    if (!phone) return null;
    const cleaned = String(phone).replace(/[\s\-()]/g, '').trim();
    if (!cleaned) return null;

    if (cleaned.startsWith('+')) {
        return cleaned;
    }
    if (cleaned.startsWith('233') && cleaned.length >= 12) {
        return `+${cleaned}`;
    }
    if (cleaned.startsWith('0') && cleaned.length === 10) {
        return `+233${cleaned.slice(1)}`;
    }
    if (cleaned.length === 9 && /^[25]/.test(cleaned)) {
        return `+233${cleaned}`;
    }
    return cleaned;
}

/**
 * Send an SMS via Vynfy HTTP API
 * @param {string} recipientPhone
 * @param {string} message
 * @returns {Promise<{sent: boolean, reason?: string, response?: any}>}
 */
async function sendVynfySms(recipientPhone, message) {
    const apiKey = process.env.VYNFY_API_KEY || VYNFY_API_KEY;
    const sender = process.env.VYNFY_SENDER_ID || VYNFY_SENDER_ID;
    const apiUrl = process.env.VYNFY_API_URL || VYNFY_API_URL;

    if (!apiKey) {
        console.warn('[SMS] VYNFY_API_KEY is not configured. Skipping SMS.');
        return { sent: false, reason: 'missing_api_key' };
    }

    const recipient = normalizeGhanaPhone(recipientPhone);
    if (!recipient || !message) {
        return { sent: false, reason: 'missing_recipient_or_message' };
    }

    try {
        const parsed = new URL(apiUrl);
        const transport = parsed.protocol === 'http:' ? http : https;
        const payload = JSON.stringify({
            sender,
            recipients: [recipient],
            message: String(message).trim()
        });

        const result = await new Promise((resolve, reject) => {
            const req = transport.request(
                {
                    hostname: parsed.hostname,
                    port: parsed.port || (parsed.protocol === 'http:' ? 80 : 443),
                    path: `${parsed.pathname}${parsed.search}`,
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${apiKey}`,
                        'x-api-key': apiKey,
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'Content-Length': Buffer.byteLength(payload)
                    },
                    timeout: 10000
                },
                (res) => {
                    let body = '';
                    res.on('data', (chunk) => {
                        body += chunk;
                    });
                    res.on('end', () => {
                        let parsedBody = body;
                        try {
                            parsedBody = JSON.parse(body);
                        } catch {
                            // keep raw text
                        }
                        resolve({ statusCode: res.statusCode || 0, body: parsedBody });
                    });
                }
            );

            req.on('timeout', () => {
                req.destroy(new Error('Vynfy SMS request timed out'));
            });
            req.on('error', reject);
            req.write(payload);
            req.end();
        });

        if (result.statusCode >= 200 && result.statusCode < 300) {
            console.log(`[SMS] Vynfy SMS sent to ${recipient} (sender: ${sender})`);
            return { sent: true, response: result.body };
        }

        console.error(`[SMS] Vynfy API returned HTTP ${result.statusCode}:`, result.body);
        return { sent: false, reason: `http_${result.statusCode}`, response: result.body };
    } catch (error) {
        console.error('[SMS] Vynfy SMS dispatch error:', error?.message || error);
        return { sent: false, reason: error?.message || 'network_error' };
    }
}

module.exports = {
    normalizeGhanaPhone,
    sendVynfySms
};
