/**
 * Confidential Hostel Manager Setup & Invite API
 * - POST /api/admin/hostel-invite : Admin generates a confidential 7-day setup link for a hostel
 * - GET  /api/manager-setup       : Validate invite token and return safe hostel/manager metadata
 * - POST /api/manager-setup       : Manager privately sets password (or verifies existing account) and Paystack payout details
 */

const crypto = require('crypto');
const https = require('https');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getPool, PAYSTACK_SECRET_KEY } = require('./config');
const { resolveGhanaBankCode, getBankNameByCode } = require('./paystackBanks');
const { sendManagerInviteEmail } = require('./sendEmail');

const BASE_APP_URL = process.env.APP_URL || 'https://www.myunihive.com';

async function ensureInviteTable(pool) {
    await pool.execute(`
        CREATE TABLE IF NOT EXISTS manager_invites (
            id INT AUTO_INCREMENT PRIMARY KEY,
            hostel_id VARCHAR(50) NOT NULL,
            email VARCHAR(255) DEFAULT NULL,
            full_name VARCHAR(150) DEFAULT NULL,
            phone VARCHAR(40) DEFAULT NULL,
            token VARCHAR(128) NOT NULL UNIQUE,
            used TINYINT(1) DEFAULT 0,
            expires_at DATETIME NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_manager_invites_token (token),
            INDEX idx_manager_invites_hostel (hostel_id)
        )
    `);
}

function makePaystackRequest(endpoint, method, data) {
    return new Promise((resolve, reject) => {
        const postData = data ? JSON.stringify(data) : null;
        const options = {
            hostname: 'api.paystack.co',
            path: endpoint,
            method,
            headers: {
                'Authorization': 'Bearer ' + PAYSTACK_SECRET_KEY,
                'Content-Type': 'application/json',
                ...(postData ? { 'Content-Length': Buffer.byteLength(postData) } : {})
            }
        };

        const req = https.request(options, (res) => {
            let body = '';
            res.on('data', (chunk) => { body += chunk; });
            res.on('end', () => {
                try {
                    resolve(JSON.parse(body));
                } catch (e) {
                    reject(e);
                }
            });
        });

        req.on('error', reject);
        if (postData) req.write(postData);
        req.end();
    });
}

async function createInviteForHostel(pool, { hostel_id, hostel_name, email, full_name, phone }) {
    await ensureInviteTable(pool);
    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await pool.execute(
        `INSERT INTO manager_invites (hostel_id, email, full_name, phone, token, used, expires_at)
         VALUES (?, ?, ?, ?, ?, 0, ?)`,
        [
            hostel_id,
            email ? String(email).trim().toLowerCase() : null,
            full_name ? String(full_name).trim() : null,
            phone ? String(phone).trim() : null,
            token,
            expiresAt
        ]
    );

    const inviteUrl = `${BASE_APP_URL}/manager-setup?token=${token}`;

    // Dispatch confidential setup link to both Email and Vynfy SMS
    if (email || phone) {
        sendManagerInviteEmail(
            email ? String(email).trim().toLowerCase() : null,
            full_name,
            hostel_name || 'your hostel',
            inviteUrl,
            phone || null
        ).catch((err) => {
            console.warn('[MANAGER_INVITE] Email/SMS dispatch skipped:', err?.message || err);
        });
    }

    return { token, inviteUrl, expiresAt };
}

// POST /api/admin/hostel-invite
async function createHostelInviteHandler(req, res) {
    if (req.role !== 'admin') {
        return res.status(403).json({ status: 'error', message: 'Admin access required' });
    }

    const { hostel_id, email, full_name, phone } = req.body || {};
    if (!hostel_id) {
        return res.status(400).json({ status: 'error', message: 'hostel_id is required' });
    }

    const pool = getPool();

    try {
        const [hostels] = await pool.execute(
            `SELECT h.id, h.name, u.email as manager_email, u.full_name as manager_name, u.phone as manager_phone
             FROM hostels h
             LEFT JOIN users u ON h.manager_id = u.id
             WHERE h.id = ?`,
            [hostel_id]
        );
        if (hostels.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Hostel not found' });
        }

        const h = hostels[0];
        const { inviteUrl, expiresAt } = await createInviteForHostel(pool, {
            hostel_id,
            hostel_name: h.name,
            email: email || h.manager_email,
            full_name: full_name || h.manager_name,
            phone: phone || h.manager_phone
        });

        return res.json({
            status: 'success',
            invite_url: inviteUrl,
            expires_at: expiresAt,
            message: 'Confidential manager setup link generated!'
        });
    } catch (error) {
        console.error('Create hostel invite error:', error);
        return res.status(500).json({ status: 'error', message: 'Failed to create invite link: ' + error.message });
    }
}

// GET /api/manager-setup?token=...
async function getManagerInviteHandler(req, res) {
    const token = req.query?.token ? String(req.query.token).trim() : '';
    if (!token) {
        return res.status(400).json({ status: 'error', message: 'Invite token is required' });
    }

    const pool = getPool();

    try {
        await ensureInviteTable(pool);
        const [rows] = await pool.execute(
            `SELECT mi.*, h.name as hostel_name, h.address as hostel_address, h.subaccount_code
             FROM manager_invites mi
             JOIN hostels h ON mi.hostel_id = h.id
             WHERE mi.token = ?
             LIMIT 1`,
            [token]
        );

        if (rows.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Invalid setup link. Please request a new link from UniHive Admin.' });
        }

        const invite = rows[0];
        if (invite.used) {
            return res.status(410).json({ status: 'error', message: 'This setup link has already been used. Please sign in normally.' });
        }
        if (new Date(invite.expires_at).getTime() < Date.now()) {
            return res.status(410).json({ status: 'error', message: 'This setup link has expired. Please request a new link from UniHive Admin.' });
        }

        let existingAccount = false;
        if (invite.email) {
            const [users] = await pool.execute(
                'SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1',
                [invite.email.toLowerCase()]
            );
            existingAccount = users.length > 0;
        }

        return res.json({
            status: 'success',
            invite: {
                hostel_id: invite.hostel_id,
                hostel_name: invite.hostel_name,
                hostel_address: invite.hostel_address,
                email: invite.email || '',
                full_name: invite.full_name || '',
                phone: invite.phone || '',
                existing_account: existingAccount,
                has_subaccount: Boolean(invite.subaccount_code)
            }
        });
    } catch (error) {
        console.error('Get manager invite error:', error);
        return res.status(500).json({ status: 'error', message: 'Failed to load invite: ' + error.message });
    }
}

// POST /api/manager-setup
async function completeManagerSetupHandler(req, res) {
    const {
        token,
        full_name,
        email,
        phone,
        gender,
        password,
        bank_code,
        account_number
    } = req.body || {};

    if (!token) {
        return res.status(400).json({ status: 'error', message: 'Setup token is required' });
    }

    const pool = getPool();

    try {
        await ensureInviteTable(pool);
        const [rows] = await pool.execute(
            `SELECT mi.*, h.name as hostel_name, h.university_id, h.subaccount_code
             FROM manager_invites mi
             JOIN hostels h ON mi.hostel_id = h.id
             WHERE mi.token = ?
             LIMIT 1`,
            [String(token).trim()]
        );

        if (rows.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Invalid setup link' });
        }

        const invite = rows[0];
        if (invite.used) {
            return res.status(410).json({ status: 'error', message: 'This setup link has already been used. Please sign in.' });
        }
        if (new Date(invite.expires_at).getTime() < Date.now()) {
            return res.status(410).json({ status: 'error', message: 'This setup link has expired.' });
        }

        const targetEmail = String(invite.email || email || '').trim().toLowerCase();
        if (!targetEmail) {
            return res.status(400).json({ status: 'error', message: 'Manager email is required' });
        }
        if (!password || String(password).length < 6) {
            return res.status(400).json({ status: 'error', message: 'Password must be at least 6 characters' });
        }

        // 1. Resolve or create manager user
        const [existingUsers] = await pool.execute(
            'SELECT id, full_name, email, phone, password, role, avatar, gender, university_id FROM users WHERE LOWER(email) = ? LIMIT 1',
            [targetEmail]
        );

        let managerUser;
        if (existingUsers.length > 0) {
            const existing = existingUsers[0];
            const validPass = await bcrypt.compare(String(password), existing.password);
            if (!validPass) {
                return res.status(401).json({
                    status: 'error',
                    message: 'An account with this email already exists. Please enter your existing account password to link this hostel.'
                });
            }

            const updatedRole = existing.role === 'student' ? 'hostel_manager' : existing.role;
            if (updatedRole !== existing.role) {
                await pool.execute('UPDATE users SET role = ? WHERE id = ?', [updatedRole, existing.id]);
            }
            managerUser = { ...existing, role: updatedRole };
        } else {
            const cleanName = String(full_name || invite.full_name || '').trim();
            if (!cleanName) {
                return res.status(400).json({ status: 'error', message: 'Full name is required' });
            }
            const cleanPhone = String(phone || invite.phone || '').trim() || null;
            const cleanGender = ['male', 'female', 'other'].includes(gender) ? gender : 'male';
            const hashedPassword = await bcrypt.hash(String(password), 10);

            const [insertRes] = await pool.execute(
                `INSERT INTO users (full_name, email, phone, university_id, password, role, gender, created_at)
                 VALUES (?, ?, ?, ?, ?, 'hostel_manager', ?, NOW())`,
                [cleanName, targetEmail, cleanPhone, invite.university_id || null, hashedPassword, cleanGender]
            );

            managerUser = {
                id: insertRes.insertId,
                full_name: cleanName,
                email: targetEmail,
                phone: cleanPhone,
                role: 'hostel_manager',
                avatar: null,
                gender: cleanGender,
                university_id: invite.university_id || null
            };
        }

        // 2. Link Paystack payout subaccount if provided
        let subaccountCode = invite.subaccount_code || null;
        let cleanBankCode = null;
        let cleanAccountNumber = null;

        if (bank_code && account_number) {
            cleanBankCode = resolveGhanaBankCode(bank_code);
            cleanAccountNumber = String(account_number).trim();

            const paystackRes = subaccountCode
                ? await makePaystackRequest(`/subaccount/${subaccountCode}`, 'PUT', {
                    settlement_bank: cleanBankCode,
                    account_number: cleanAccountNumber,
                    percentage_charge: 5
                })
                : await makePaystackRequest('/subaccount', 'POST', {
                    business_name: invite.hostel_name,
                    settlement_bank: cleanBankCode,
                    account_number: cleanAccountNumber,
                    percentage_charge: 5
                });

            if (!paystackRes || !paystackRes.status) {
                return res.status(400).json({
                    status: 'error',
                    message: paystackRes?.message || 'Paystack rejected the bank/MoMo details. Please verify and try again.'
                });
            }

            subaccountCode = paystackRes.data?.subaccount_code || subaccountCode;
        }

        // 3. Assign hostel manager_id (and payout details if updated)
        if (cleanBankCode && cleanAccountNumber) {
            await pool.execute(
                'UPDATE hostels SET manager_id = ?, subaccount_code = ?, bank_name = ?, account_number = ? WHERE id = ?',
                [managerUser.id, subaccountCode, cleanBankCode, cleanAccountNumber, invite.hostel_id]
            );
        } else {
            await pool.execute(
                'UPDATE hostels SET manager_id = ? WHERE id = ?',
                [managerUser.id, invite.hostel_id]
            );
        }

        // 4. Mark invite as used
        await pool.execute('UPDATE manager_invites SET used = 1 WHERE id = ?', [invite.id]);

        const jwtToken = jwt.sign(
            { id: managerUser.id, email: managerUser.email, role: managerUser.role },
            process.env.JWT_SECRET || 'UniHiveChangeMePleaseReplaceThisInProduction',
            { expiresIn: '7d' }
        );

        return res.json({
            status: 'success',
            message: `Setup complete! ${invite.hostel_name} is now linked to your account.`,
            token: jwtToken,
            bank_name: cleanBankCode ? getBankNameByCode(cleanBankCode) : null,
            subaccount_code: subaccountCode,
            user: {
                id: managerUser.id,
                full_name: managerUser.full_name,
                email: managerUser.email,
                phone: managerUser.phone,
                role: managerUser.role,
                avatar: managerUser.avatar,
                gender: managerUser.gender,
                university_id: managerUser.university_id
            }
        });
    } catch (error) {
        console.error('Complete manager setup error:', error);
        return res.status(500).json({ status: 'error', message: 'Failed to complete setup: ' + error.message });
    }
}

module.exports = {
    createInviteForHostel,
    createHostelInviteHandler,
    getManagerInviteHandler,
    completeManagerSetupHandler
};
