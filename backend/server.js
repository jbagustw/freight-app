// server.js - Backend API Server
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'freight_forwarding',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test database connection
async function testConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('✅ Database connected successfully');
        connection.release();
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
    }
}

testConnection();

// ==================== API ROUTES ====================

// Root endpoint
app.get('/api', (req, res) => {
    res.json({
        message: 'Freight Forwarding API',
        version: '1.0.0',
        endpoints: {
            customers: '/api/customers',
            vendors: '/api/vendors',
            orders: '/api/orders',
            invoices: '/api/invoices',
            payments: '/api/payments',
            expenses: '/api/expenses',
            shipping_instructions: '/api/shipping-instructions',
            spkic: '/api/spkic',
            general_ledger: '/api/general-ledger',
            reports: '/api/reports'
        }
    });
});

// ==================== CUSTOMERS ====================
app.get('/api/customers', async (req, res) => {
    try {
        const [rows] = await pool.execute('SELECT * FROM customers ORDER BY name');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/customers/:id', async (req, res) => {
    try {
        const [rows] = await pool.execute('SELECT * FROM customers WHERE customer_id = ?', [req.params.id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Customer not found' });
        }
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/customers', async (req, res) => {
    try {
        const { name, address, contact_person, phone, email } = req.body;
        const [result] = await pool.execute(
            'INSERT INTO customers (name, address, contact_person, phone, email) VALUES (?, ?, ?, ?, ?)',
            [name, address, contact_person, phone, email]
        );
        res.status(201).json({ 
            customer_id: result.insertId, 
            message: 'Customer created successfully' 
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/customers/:id', async (req, res) => {
    try {
        const { name, address, contact_person, phone, email } = req.body;
        const [result] = await pool.execute(
            'UPDATE customers SET name = ?, address = ?, contact_person = ?, phone = ?, email = ? WHERE customer_id = ?',
            [name, address, contact_person, phone, email, req.params.id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Customer not found' });
        }
        res.json({ message: 'Customer updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== VENDORS ====================
app.get('/api/vendors', async (req, res) => {
    try {
        const [rows] = await pool.execute('SELECT * FROM vendors ORDER BY name');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/vendors/:id', async (req, res) => {
    try {
        const [rows] = await pool.execute('SELECT * FROM vendors WHERE vendor_id = ?', [req.params.id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Vendor not found' });
        }
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/vendors', async (req, res) => {
    try {
        const { name, type, contact, phone, email } = req.body;
        const [result] = await pool.execute(
            'INSERT INTO vendors (name, type, contact, phone, email) VALUES (?, ?, ?, ?, ?)',
            [name, type, contact, phone, email]
        );
        res.status(201).json({ 
            vendor_id: result.insertId, 
            message: 'Vendor created successfully' 
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== ORDERS ====================
app.get('/api/orders', async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT o.*, c.name as customer_name 
            FROM orders o
            LEFT JOIN customers c ON o.customer_id = c.customer_id
            ORDER BY o.order_date DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/orders/:id', async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT o.*, c.name as customer_name, c.email as customer_email
            FROM orders o
            LEFT JOIN customers c ON o.customer_id = c.customer_id
            WHERE o.order_id = ?
        `, [req.params.id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Order not found' });
        }
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/orders', async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        
        const { customer_id, route, shipment_date, cargo_type, volume, weight, total_amount } = req.body;
        const [result] = await connection.execute(
            `INSERT INTO orders (customer_id, route, shipment_date, cargo_type, volume, weight, 
             total_amount, status, order_date) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
            [customer_id, route, shipment_date, cargo_type, volume, weight, total_amount]
        );
        
        // Create GL entry for order
        await connection.execute(
            `INSERT INTO general_ledger (date, account_id, debit, credit, reference, description)
             VALUES (NOW(), 1200, ?, 0, CONCAT('ORD-', ?), 'Order Created')`,
            [total_amount, result.insertId]
        );
        
        await connection.commit();
        res.status(201).json({ 
            order_id: result.insertId, 
            message: 'Order created successfully' 
        });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
});

// ==================== SHIPPING INSTRUCTIONS ====================
app.get('/api/shipping-instructions', async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT si.*, o.route, c.name as customer_name
            FROM shipping_instructions si
            LEFT JOIN orders o ON si.order_id = o.order_id
            LEFT JOIN customers c ON o.customer_id = c.customer_id
            ORDER BY si.created_date DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/shipping-instructions/order/:orderId', async (req, res) => {
    try {
        const [rows] = await pool.execute(
            'SELECT * FROM shipping_instructions WHERE order_id = ?',
            [req.params.orderId]
        );
        res.json(rows.length > 0 ? rows[0] : null);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/shipping-instructions', async (req, res) => {
    try {
        const { 
            order_id, vessel_name, voyage_no, port_loading, 
            port_discharge, consignee, notify_party, cargo_description 
        } = req.body;
        
        const [result] = await pool.execute(
            `INSERT INTO shipping_instructions (order_id, vessel_name, voyage_no, port_loading,
             port_discharge, consignee, notify_party, cargo_description, created_date)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
            [order_id, vessel_name, voyage_no, port_loading, port_discharge, 
             consignee, notify_party, cargo_description]
        );
        
        res.status(201).json({ 
            si_id: result.insertId, 
            message: 'Shipping Instruction created successfully' 
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== SPKIC ====================
app.get('/api/spkic', async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT s.*, o.route, c.name as customer_name
            FROM spkic s
            LEFT JOIN orders o ON s.order_id = o.order_id
            LEFT JOIN customers c ON o.customer_id = c.customer_id
            ORDER BY s.created_date DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/spkic/order/:orderId', async (req, res) => {
    try {
        const [rows] = await pool.execute(
            'SELECT * FROM spkic WHERE order_id = ?',
            [req.params.orderId]
        );
        res.json(rows.length > 0 ? rows[0] : null);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/spkic', async (req, res) => {
    try {
        const { order_id, container_no, seal_no, declaration_text, signed_by } = req.body;
        
        const [result] = await pool.execute(
            `INSERT INTO spkic (order_id, container_no, seal_no, declaration_text, signed_by, created_date)
             VALUES (?, ?, ?, ?, ?, NOW())`,
            [order_id, container_no, seal_no, declaration_text, signed_by]
        );
        
        res.status(201).json({ 
            spkic_id: result.insertId, 
            message: 'SPKIC created successfully' 
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== INVOICES ====================
app.get('/api/invoices', async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT i.*, o.route, c.name as customer_name,
                   CASE WHEN i.status = 'paid' THEN 'Paid' 
                        WHEN i.due_date < CURDATE() THEN 'Overdue'
                        ELSE 'Pending' END as payment_status
            FROM invoices i
            LEFT JOIN orders o ON i.order_id = o.order_id
            LEFT JOIN customers c ON o.customer_id = c.customer_id
            ORDER BY i.invoice_date DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/invoices/unpaid', async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT i.*, o.route, c.name as customer_name
            FROM invoices i
            LEFT JOIN orders o ON i.order_id = o.order_id
            LEFT JOIN customers c ON o.customer_id = c.customer_id
            WHERE i.status != 'paid'
            ORDER BY i.due_date ASC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/invoices', async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        
        const { order_id, due_date, total_amount, tax_amount, discount_amount } = req.body;
        
        // Check if SI and SPKIC exist
        const [siCheck] = await connection.execute(
            'SELECT si_id FROM shipping_instructions WHERE order_id = ?',
            [order_id]
        );
        const [spkicCheck] = await connection.execute(
            'SELECT spkic_id FROM spkic WHERE order_id = ?',
            [order_id]
        );
        
        if (siCheck.length === 0 || spkicCheck.length === 0) {
            throw new Error('Cannot create invoice. SI and SPKIC documents must be completed first.');
        }
        
        // Generate invoice number
        const invoiceNo = `INV-${Date.now()}`;
        const finalAmount = total_amount + (tax_amount || 0) - (discount_amount || 0);
        
        const [result] = await connection.execute(
            `INSERT INTO invoices (invoice_no, order_id, invoice_date, due_date, 
             subtotal_amount, tax_amount, discount_amount, total_amount, status)
             VALUES (?, ?, NOW(), ?, ?, ?, ?, ?, 'pending')`,
            [invoiceNo, order_id, due_date, total_amount, tax_amount || 0, discount_amount || 0, finalAmount]
        );
        
        // Create GL entries
        await connection.execute(
            `INSERT INTO general_ledger (date, account_id, debit, credit, reference, description)
             VALUES (NOW(), 1200, ?, 0, ?, 'Invoice Created - Account Receivable')`,
            [finalAmount, invoiceNo]
        );
        
        await connection.execute(
            `INSERT INTO general_ledger (date, account_id, debit, credit, reference, description)
             VALUES (NOW(), 4000, 0, ?, ?, 'Invoice Created - Revenue')`,
            [total_amount, invoiceNo]
        );
        
        if (tax_amount > 0) {
            await connection.execute(
                `INSERT INTO general_ledger (date, account_id, debit, credit, reference, description)
                 VALUES (NOW(), 2300, 0, ?, ?, 'Invoice Created - Tax Payable')`,
                [tax_amount, invoiceNo]
            );
        }
        
        // Update order status
        await connection.execute(
            'UPDATE orders SET status = ? WHERE order_id = ?',
            ['invoiced', order_id]
        );
        
        await connection.commit();
        res.status(201).json({ 
            invoice_id: result.insertId,
            invoice_no: invoiceNo,
            message: 'Invoice created successfully' 
        });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
});

// ==================== PAYMENTS ====================
app.get('/api/payments', async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT p.*, i.invoice_no, c.name as customer_name
            FROM payments p
            LEFT JOIN invoices i ON p.invoice_id = i.invoice_id
            LEFT JOIN orders o ON i.order_id = o.order_id
            LEFT JOIN customers c ON o.customer_id = c.customer_id
            ORDER BY p.payment_date DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/payments', async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        
        const { invoice_id, amount, method, reference_no } = req.body;
        
        // Get invoice details
        const [invoice] = await connection.execute(
            'SELECT * FROM invoices WHERE invoice_id = ?',
            [invoice_id]
        );
        
        if (invoice.length === 0) {
            throw new Error('Invoice not found');
        }
        
        const [result] = await connection.execute(
            `INSERT INTO payments (invoice_id, payment_date, amount, method, reference_no, status)
             VALUES (?, NOW(), ?, ?, ?, 'completed')`,
            [invoice_id, amount, method, reference_no]
        );
        
        // Update cash/bank
        await connection.execute(
            `INSERT INTO cash_bank (date, type, source, amount, description)
             VALUES (NOW(), 'in', 'payment', ?, CONCAT('Payment for Invoice ', ?))`,
            [amount, invoice[0].invoice_no]
        );
        
        // Create GL entries
        await connection.execute(
            `INSERT INTO general_ledger (date, account_id, debit, credit, reference, description)
             VALUES (NOW(), 1000, ?, 0, ?, 'Payment Received - Cash/Bank')`,
            [amount, invoice[0].invoice_no]
        );
        
        await connection.execute(
            `INSERT INTO general_ledger (date, account_id, debit, credit, reference, description)
             VALUES (NOW(), 1200, 0, ?, ?, 'Payment Received - Account Receivable')`,
            [amount, invoice[0].invoice_no]
        );
        
        // Check if invoice is fully paid
        const [totalPaid] = await connection.execute(
            'SELECT SUM(amount) as total FROM payments WHERE invoice_id = ?',
            [invoice_id]
        );
        
        if (totalPaid[0].total >= invoice[0].total_amount) {
            await connection.execute(
                'UPDATE invoices SET status = ? WHERE invoice_id = ?',
                ['paid', invoice_id]
            );
        }
        
        await connection.commit();
        res.status(201).json({ 
            payment_id: result.insertId, 
            message: 'Payment recorded successfully' 
        });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
});

// ==================== EXPENSES ====================
app.get('/api/expenses', async (req, res) => {
    try {
        const [rows] = await pool.execute(`
            SELECT e.*, v.name as vendor_name, o.route
            FROM expenses e
            LEFT JOIN vendors v ON e.vendor_id = v.vendor_id
            LEFT JOIN orders o ON e.order_id = o.order_id
            ORDER BY e.expense_date DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/expenses', async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        
        const { vendor_id, order_id, category, amount, description } = req.body;
        
        const [result] = await connection.execute(
            `INSERT INTO expenses (vendor_id, order_id, expense_date, category, amount, description, status)
             VALUES (?, ?, NOW(), ?, ?, ?, 'pending')`,
            [vendor_id, order_id, category, amount, description]
        );
        
        // Determine expense account based on category
        let accountId = 5000; // Default expense account
        if (category === 'vessel') accountId = 5100;
        else if (category === 'operational') accountId = 5200;
        else if (category === 'administrative') accountId = 5300;
        
        // Create GL entries
        await connection.execute(
            `INSERT INTO general_ledger (date, account_id, debit, credit, reference, description)
             VALUES (NOW(), ?, ?, 0, CONCAT('EXP-', ?), ?)`,
            [accountId, amount, result.insertId, description]
        );
        
        await connection.execute(
            `INSERT INTO general_ledger (date, account_id, debit, credit, reference, description)
             VALUES (NOW(), 2100, 0, ?, CONCAT('EXP-', ?), CONCAT('Payable to vendor for ', ?))`,
            [amount, result.insertId, description]
        );
        
        await connection.commit();
        res.status(201).json({ 
            expense_id: result.insertId, 
            message: 'Expense recorded successfully' 
        });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
});

// ==================== GENERAL LEDGER ====================
app.get('/api/general-ledger', async (req, res) => {
    try {
        const { start_date, end_date, account_id } = req.query;
        let query = `
            SELECT gl.*, coa.account_code, coa.account_name
            FROM general_ledger gl
            LEFT JOIN chart_of_accounts coa ON gl.account_id = coa.account_id
            WHERE 1=1
        `;
        const params = [];
        
        if (start_date) {
            query += ' AND gl.date >= ?';
            params.push(start_date);
        }
        if (end_date) {
            query += ' AND gl.date <= ?';
            params.push(end_date);
        }
        if (account_id) {
            query += ' AND gl.account_id = ?';
            params.push(account_id);
        }
        
        query += ' ORDER BY gl.date DESC, gl.gl_id DESC';
        
        const [rows] = await pool.execute(query, params);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== CHART OF ACCOUNTS ====================
app.get('/api/chart-of-accounts', async (req, res) => {
    try {
        const [rows] = await pool.execute(
            'SELECT * FROM chart_of_accounts ORDER BY account_code'
        );
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== REPORTS ====================
app.get('/api/reports/profit-loss', async (req, res) => {
    try {
        const { start_date, end_date } = req.query;
        
        // Get revenues
        const [revenues] = await pool.execute(`
            SELECT coa.account_name, SUM(gl.credit - gl.debit) as amount
            FROM general_ledger gl
            JOIN chart_of_accounts coa ON gl.account_id = coa.account_id
            WHERE coa.account_type = 'revenue'
            ${start_date ? 'AND gl.date >= ?' : ''}
            ${end_date ? 'AND gl.date <= ?' : ''}
            GROUP BY coa.account_id, coa.account_name
        `, [start_date, end_date].filter(Boolean));
        
        // Get expenses
        const [expenses] = await pool.execute(`
            SELECT coa.account_name, SUM(gl.debit - gl.credit) as amount
            FROM general_ledger gl
            JOIN chart_of_accounts coa ON gl.account_id = coa.account_id
            WHERE coa.account_type = 'expense'
            ${start_date ? 'AND gl.date >= ?' : ''}
            ${end_date ? 'AND gl.date <= ?' : ''}
            GROUP BY coa.account_id, coa.account_name
        `, [start_date, end_date].filter(Boolean));
        
        const totalRevenue = revenues.reduce((sum, r) => sum + r.amount, 0);
        const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
        const netIncome = totalRevenue - totalExpense;
        
        res.json({
            period: { start_date, end_date },
            revenues,
            expenses,
            summary: {
                total_revenue: totalRevenue,
                total_expense: totalExpense,
                net_income: netIncome
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/reports/balance-sheet', async (req, res) => {
    try {
        const { as_of_date } = req.query;
        const date = as_of_date || new Date().toISOString().split('T')[0];
        
        // Get assets
        const [assets] = await pool.execute(`
            SELECT coa.account_name, SUM(gl.debit - gl.credit) as amount
            FROM general_ledger gl
            JOIN chart_of_accounts coa ON gl.account_id = coa.account_id
            WHERE coa.account_type = 'asset'
            AND gl.date <= ?
            GROUP BY coa.account_id, coa.account_name
            HAVING amount != 0
        `, [date]);
        
        // Get liabilities
        const [liabilities] = await pool.execute(`
            SELECT coa.account_name, SUM(gl.credit - gl.debit) as amount
            FROM general_ledger gl
            JOIN chart_of_accounts coa ON gl.account_id = coa.account_id
            WHERE coa.account_type = 'liability'
            AND gl.date <= ?
            GROUP BY coa.account_id, coa.account_name
            HAVING amount != 0
        `, [date]);
        
        // Get equity
        const [equity] = await pool.execute(`
            SELECT coa.account_name, SUM(gl.credit - gl.debit) as amount
            FROM general_ledger gl
            JOIN chart_of_accounts coa ON gl.account_id = coa.account_id
            WHERE coa.account_type = 'equity'
            AND gl.date <= ?
            GROUP BY coa.account_id, coa.account_name
            HAVING amount != 0
        `, [date]);
        
        const totalAssets = assets.reduce((sum, a) => sum + a.amount, 0);
        const totalLiabilities = liabilities.reduce((sum, l) => sum + l.amount, 0);
        const totalEquity = equity.reduce((sum, e) => sum + e.amount, 0);
        
        res.json({
            as_of_date: date,
            assets,
            liabilities,
            equity,
            summary: {
                total_assets: totalAssets,
                total_liabilities: totalLiabilities,
                total_equity: totalEquity,
                balance_check: totalAssets - (totalLiabilities + totalEquity)
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/reports/cash-flow', async (req, res) => {
    try {
        const { start_date, end_date } = req.query;
        
        // Get cash inflows
        const [inflows] = await pool.execute(`
            SELECT source, SUM(amount) as amount
            FROM cash_bank
            WHERE type = 'in'
            ${start_date ? 'AND date >= ?' : ''}
            ${end_date ? 'AND date <= ?' : ''}
            GROUP BY source
        `, [start_date, end_date].filter(Boolean));
        
        // Get cash outflows
        const [outflows] = await pool.execute(`
            SELECT source, SUM(amount) as amount
            FROM cash_bank
            WHERE type = 'out'
            ${start_date ? 'AND date >= ?' : ''}
            ${end_date ? 'AND date <= ?' : ''}
            GROUP BY source
        `, [start_date, end_date].filter(Boolean));
        
        // Get opening and closing balance
        const [opening] = await pool.execute(`
            SELECT COALESCE(SUM(CASE WHEN type = 'in' THEN amount ELSE -amount END), 0) as balance
            FROM cash_bank
            WHERE date < ?
        `, [start_date || '1900-01-01']);
        
        const [closing] = await pool.execute(`
            SELECT COALESCE(SUM(CASE WHEN type = 'in' THEN amount ELSE -amount END), 0) as balance
            FROM cash_bank
            WHERE date <= ?
        `, [end_date || new Date().toISOString().split('T')[0]]);
        
        const totalInflows = inflows.reduce((sum, i) => sum + i.amount, 0);
        const totalOutflows = outflows.reduce((sum, o) => sum + o.amount, 0);
        const netCashFlow = totalInflows - totalOutflows;
        
        res.json({
            period: { start_date, end_date },
            opening_balance: opening[0].balance,
            inflows,
            outflows,
            closing_balance: closing[0].balance,
            summary: {
                total_inflows: totalInflows,
                total_outflows: totalOutflows,
                net_cash_flow: netCashFlow
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== DASHBOARD STATS ====================
app.get('/api/dashboard/stats', async (req, res) => {
    try {
        // Get total orders this month
        const [orders] = await pool.execute(`
            SELECT COUNT(*) as total, SUM(total_amount) as amount
            FROM orders
            WHERE MONTH(order_date) = MONTH(CURRENT_DATE())
            AND YEAR(order_date) = YEAR(CURRENT_DATE())
        `);
        
        // Get pending invoices
        const [invoices] = await pool.execute(`
            SELECT COUNT(*) as total, SUM(total_amount) as amount
            FROM invoices
            WHERE status != 'paid'
        `);
        
        // Get this month's revenue
        const [revenue] = await pool.execute(`
            SELECT SUM(amount) as total
            FROM payments
            WHERE MONTH(payment_date) = MONTH(CURRENT_DATE())
            AND YEAR(payment_date) = YEAR(CURRENT_DATE())
        `);
        
        // Get this month's expenses
        const [expenses] = await pool.execute(`
            SELECT SUM(amount) as total
            FROM expenses
            WHERE MONTH(expense_date) = MONTH(CURRENT_DATE())
            AND YEAR(expense_date) = YEAR(CURRENT_DATE())
        `);
        
        res.json({
            orders: {
                count: orders[0].total || 0,
                amount: orders[0].amount || 0
            },
            pending_invoices: {
                count: invoices[0].total || 0,
                amount: invoices[0].amount || 0
            },
            revenue: revenue[0].total || 0,
            expenses: expenses[0].total || 0
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        error: 'Something went wrong!',
        message: err.message 
    });
});

// Start server
const PORT = process.env.API_PORT || 3001;
app.listen(PORT, () => {
    console.log(`✅ Backend API server running on http://localhost:${PORT}`);
    console.log(`📚 API Documentation: http://localhost:${PORT}/api`);
});