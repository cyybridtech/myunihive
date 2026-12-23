/**
 * Create Hostel API
 * POST /api/createHostel
 * Requires: admin or manager role
 */

const { getPool, PAYSTACK_SECRET_KEY } = require('./config');
const { resolveGhanaBankCode } = require('./paystackBanks');
const { createInviteForHostel } = require('./managerSetup');
const https = require('https');

async function createHostelHandler(req, res) {
    console.log('[CREATE_HOSTEL] incoming', {
        role: req.role,
        user_id: req.user_id,
        bodyKeys: req.body ? Object.keys(req.body) : []
    });

    const { name, university_id, address, description, distance_from_campus, price_range, main_image, 
           bank_code, account_number, manager_full_name, manager_email, manager_password, manager_phone, manager_gender,
           send_manager_invite, lat, lng, payment_period } = req.body || {};
    const user_role = req.role;
    const user_id = req.user_id;


    const isManagerRole = user_role === 'manager' || user_role === 'hostel_manager';
    if (!user_role || !user_id || (user_role !== 'admin' && !isManagerRole)) {
        return res.status(403).json({ status: 'error', message: 'Admin or hostel manager access required' });
    }

    if (!name || !university_id) {
        return res.status(400).json({ status: 'error', message: 'Missing required fields' });
    }

    const pool = getPool();
    let manager_id = null;
    let subaccount_code = null;
    let paystack_data = { success: false, message: 'No bank details provided' };

    try {
        const cleanBankCode = resolveGhanaBankCode(bank_code);

        // Create Paystack subaccount if bank details provided
        if (cleanBankCode && account_number) {
            const subData = JSON.stringify({
                business_name: name,
                settlement_bank: cleanBankCode,
                account_number: String(account_number).trim(),
                percentage_charge: 5
            });

            try {
                const paystackResult = await makePaystackRequest('/subaccount', 'POST', subData);
                if (paystackResult && paystackResult.status) {
                    subaccount_code = paystackResult.data.subaccount_code;
                    paystack_data = { success: true, message: 'Subaccount created', subaccount_code };
                    console.log(`[CREATE_HOSTEL] Successfully created Paystack subaccount ${subaccount_code} for ${name}`);
                } else {
                    console.error('[CREATE_HOSTEL] Paystack subaccount rejection:', paystackResult ? paystackResult.message : 'Unknown rejection');
                    paystack_data = { success: false, message: paystackResult ? paystackResult.message : 'Paystack subaccount creation rejected' };
                }
            } catch (paystackError) {
                console.error('[CREATE_HOSTEL] Paystack network error:', paystackError.message);
                paystack_data = { success: false, message: paystackError.message };
            }
        }

        // Create or reuse hostel manager user if provided, otherwise use current manager account for manager role
        if (isManagerRole) {
            manager_id = user_id;
        } else if (manager_email && !send_manager_invite) {
            const cleanManagerEmail = String(manager_email).trim().toLowerCase();
            const [existing] = await pool.execute(
                'SELECT id, role FROM users WHERE LOWER(email) = ? LIMIT 1',
                [cleanManagerEmail]
            );

            if (existing.length > 0) {
                // Allow the same manager email to own/manage multiple hostels
                manager_id = existing[0].id;
                if (existing[0].role === 'student') {
                    await pool.execute("UPDATE users SET role = 'hostel_manager' WHERE id = ?", [manager_id]);
                }
            } else if (manager_full_name && manager_password) {
                const bcrypt = require('bcryptjs');
                const managerPassword = bcrypt.hashSync(manager_password, 10);

                const [managerResult] = await pool.execute(
                    `INSERT INTO users (full_name, email, phone, university_id, password, role, gender, created_at) 
                    VALUES (?, ?, ?, ?, ?, 'hostel_manager', ?, NOW())`,
                    [manager_full_name, cleanManagerEmail, manager_phone || null, university_id, managerPassword, manager_gender || 'male']
                );

                manager_id = managerResult.insertId;
            }
        }

        // Generate hostel ID
        const id = 'h' + Date.now() + Math.floor(Math.random() * 900) + 100;
        
        let gallery_json = null;
        if (req.body.gallery && Array.isArray(req.body.gallery)) {
            gallery_json = JSON.stringify(req.body.gallery);
        }



        // Build insert dynamically to match whatever columns exist in the connected DB.
        // Your current XAMPP `hostels` table does NOT include `commission_type` and `platform_fee`.
        const [columnsRows] = await pool.execute('SHOW COLUMNS FROM hostels');
        const existingCols = new Set(columnsRows.map(r => r.Field));

        const allCols = [
            'id', 'name', 'university_id', 'address', 'description', 'distance_from_campus',
            'price_range', 'main_image', 'gallery',
            'lat', 'lng',
            'verified', 'manager_id', 'subaccount_code', 'bank_name', 'account_number',
            'commission_type', 'platform_fee', 'payment_period', 'facilities'
        ];

        let facilities_json = null;
        if (req.body.facilities) {
            try {
                // Front end sends a comma-separated string
                const arr = req.body.facilities.split(',').map(f => f.trim()).filter(Boolean);
                facilities_json = JSON.stringify(arr);
            } catch (e) {
                console.error("Facilities parse error", e);
            }
        }

        const allVals = [
            id,
            name,
            university_id,
            address || '',
            description || '',
            distance_from_campus || '1.0km',
            price_range || 'GH₵1000-2000',
            main_image || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800&q=80',
            gallery_json,
            lat != null && lat !== '' ? Number(lat) : null,
            lng != null && lng !== '' ? Number(lng) : null,
            1,
            manager_id,
            subaccount_code,
            cleanBankCode || bank_code || '',
            account_number || '',
            req.body.commission_type || 'split',
            req.body.platform_fee != null ? req.body.platform_fee : 0,
            payment_period || 'semester',
            facilities_json
        ];

        // Filter to only columns that exist
        const finalCols = [];
        const finalVals = [];
        for (let i = 0; i < allCols.length; i++) {
            if (existingCols.has(allCols[i])) {
                finalCols.push(allCols[i]);
                finalVals.push(allVals[i]);
            }
        }

        // If critical columns are missing, fail loudly
        const critical = ['id', 'name', 'university_id'];
        const missingCritical = critical.filter(c => !existingCols.has(c));
        if (missingCritical.length) {
            throw new Error('Hostels table missing critical columns: ' + missingCritical.join(', '));
        }

        const placeholders = finalCols.map(() => '?').join(', ');
        const insertSql = `INSERT INTO hostels (${finalCols.join(', ')}) VALUES (${placeholders})`;

        await pool.execute(insertSql, finalVals);

        let invite_url = null;
        if (!isManagerRole && (send_manager_invite || (!manager_id && (manager_email || manager_phone)))) {
            try {
                const inviteRes = await createInviteForHostel(pool, {
                    hostel_id: id,
                    hostel_name: name,
                    email: manager_email,
                    full_name: manager_full_name,
                    phone: manager_phone
                });
                invite_url = inviteRes.inviteUrl;
            } catch (inviteErr) {
                console.warn('[CREATE_HOSTEL] Failed to generate manager invite:', inviteErr.message);
            }
        }

        res.json({
            status: 'success',
            id: id,
            manager_id: manager_id,
            invite_url: invite_url,
            paystack: paystack_data,
            subaccount_code: subaccount_code
        });

    } catch (error) {
        const mysqlMessage = error && error.message ? error.message : String(error);
        const mysqlCode = error && error.code ? error.code : undefined;
        const sqlMessage = error && error.sqlMessage ? error.sqlMessage : undefined;
        const sqlState = error && error.sqlState ? error.sqlState : undefined;

        console.error('[CREATE_HOSTEL] DB insert failed:', {
            message: mysqlMessage,
            code: mysqlCode,
            sqlMessage,
            sqlState,
        });

        res.status(500).json({
            status: 'error',
            message: 'DB insert failed',
            db_error: sqlMessage || mysqlMessage,
            db_code: mysqlCode,
            db_sql_state: sqlState,
            paystack: paystack_data
        });
    }
}


/**
 * Helper function to make Paystack API requests
 */
function makePaystackRequest(endpoint, method, data) {
    return new Promise((resolve, reject) => {
        const postData = typeof data === 'string' ? data : (data ? JSON.stringify(data) : null);
        const options = {
            hostname: 'api.paystack.co',
            path: endpoint,
            method: method,
            headers: {
                'Authorization': 'Bearer ' + PAYSTACK_SECRET_KEY,
                'Content-Type': 'application/json',
                ...(postData ? { 'Content-Length': Buffer.byteLength(postData) } : {})
            }
        };

        const req = https.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    const result = JSON.parse(body);
                    resolve(result);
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

module.exports = createHostelHandler;
