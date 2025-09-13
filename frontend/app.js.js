// app.js - Main Frontend Server
const express = require('express');
const path = require('path');
const session = require('express-session');
const axios = require('axios');
const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Session configuration
app.use(session({
    secret: 'freight-forwarding-secret-key',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }
}));

// API Base URL
const API_URL = process.env.API_URL || 'http://localhost:3001/api';

// Middleware untuk check authentication
const isAuthenticated = (req, res, next) => {
    if (req.session.user) {
        next();
    } else {
        res.redirect('/login');
    }
};

// Routes
// Landing/Login page
app.get('/', (req, res) => {
    if (req.session.user) {
        res.redirect('/dashboard');
    } else {
        res.redirect('/login');
    }
});

app.get('/login', (req, res) => {
    res.render('login', { error: null });
});

app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    // Simple authentication (in production, use proper auth)
    if (username === 'admin' && password === 'admin123') {
        req.session.user = { username, role: 'admin' };
        res.redirect('/dashboard');
    } else {
        res.render('login', { error: 'Invalid credentials' });
    }
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

// Dashboard
app.get('/dashboard', isAuthenticated, async (req, res) => {
    try {
        // Fetch dashboard data from API
        const dashboardData = {
            totalOrders: 0,
            pendingInvoices: 0,
            totalRevenue: 0,
            totalExpenses: 0
        };
        
        res.render('dashboard', { 
            user: req.session.user,
            data: dashboardData 
        });
    } catch (error) {
        res.render('dashboard', { 
            user: req.session.user,
            data: null,
            error: error.message 
        });
    }
});

// Order Management
app.get('/orders', isAuthenticated, async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/orders`);
        res.render('orders/index', { 
            user: req.session.user,
            orders: response.data 
        });
    } catch (error) {
        res.render('orders/index', { 
            user: req.session.user,
            orders: [],
            error: error.message 
        });
    }
});

app.get('/orders/new', isAuthenticated, async (req, res) => {
    try {
        const customers = await axios.get(`${API_URL}/customers`);
        res.render('orders/new', { 
            user: req.session.user,
            customers: customers.data 
        });
    } catch (error) {
        res.render('orders/new', { 
            user: req.session.user,
            customers: [],
            error: error.message 
        });
    }
});

app.post('/orders/create', isAuthenticated, async (req, res) => {
    try {
        await axios.post(`${API_URL}/orders`, req.body);
        res.redirect('/orders');
    } catch (error) {
        res.redirect('/orders/new?error=' + error.message);
    }
});

app.get('/orders/:id', isAuthenticated, async (req, res) => {
    try {
        const order = await axios.get(`${API_URL}/orders/${req.params.id}`);
        res.render('orders/detail', { 
            user: req.session.user,
            order: order.data 
        });
    } catch (error) {
        res.redirect('/orders?error=' + error.message);
    }
});

// Shipping Instruction
app.get('/shipping-instruction', isAuthenticated, async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/shipping-instructions`);
        res.render('shipping/index', { 
            user: req.session.user,
            instructions: response.data 
        });
    } catch (error) {
        res.render('shipping/index', { 
            user: req.session.user,
            instructions: [],
            error: error.message 
        });
    }
});

app.get('/shipping-instruction/new/:orderId', isAuthenticated, async (req, res) => {
    try {
        const order = await axios.get(`${API_URL}/orders/${req.params.orderId}`);
        res.render('shipping/new', { 
            user: req.session.user,
            order: order.data 
        });
    } catch (error) {
        res.redirect('/orders?error=' + error.message);
    }
});

// SPKIC
app.get('/spkic', isAuthenticated, async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/spkic`);
        res.render('spkic/index', { 
            user: req.session.user,
            spkicList: response.data 
        });
    } catch (error) {
        res.render('spkic/index', { 
            user: req.session.user,
            spkicList: [],
            error: error.message 
        });
    }
});

// Invoices
app.get('/invoices', isAuthenticated, async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/invoices`);
        res.render('invoices/index', { 
            user: req.session.user,
            invoices: response.data 
        });
    } catch (error) {
        res.render('invoices/index', { 
            user: req.session.user,
            invoices: [],
            error: error.message 
        });
    }
});

app.get('/invoices/generate/:orderId', isAuthenticated, async (req, res) => {
    try {
        // Check if SI and SPKIC exist for this order
        const order = await axios.get(`${API_URL}/orders/${req.params.orderId}`);
        const si = await axios.get(`${API_URL}/shipping-instructions/order/${req.params.orderId}`);
        const spkic = await axios.get(`${API_URL}/spkic/order/${req.params.orderId}`);
        
        if (si.data && spkic.data) {
            res.render('invoices/generate', { 
                user: req.session.user,
                order: order.data,
                canGenerate: true 
            });
        } else {
            res.render('invoices/generate', { 
                user: req.session.user,
                order: order.data,
                canGenerate: false,
                message: 'Dokumen SI dan SPKIC harus lengkap sebelum membuat invoice' 
            });
        }
    } catch (error) {
        res.redirect('/orders?error=' + error.message);
    }
});

// Payments
app.get('/payments', isAuthenticated, async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/payments`);
        res.render('payments/index', { 
            user: req.session.user,
            payments: response.data 
        });
    } catch (error) {
        res.render('payments/index', { 
            user: req.session.user,
            payments: [],
            error: error.message 
        });
    }
});

app.get('/payments/new', isAuthenticated, async (req, res) => {
    try {
        const invoices = await axios.get(`${API_URL}/invoices/unpaid`);
        res.render('payments/new', { 
            user: req.session.user,
            invoices: invoices.data 
        });
    } catch (error) {
        res.render('payments/new', { 
            user: req.session.user,
            invoices: [],
            error: error.message 
        });
    }
});

// Expenses
app.get('/expenses', isAuthenticated, async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/expenses`);
        res.render('expenses/index', { 
            user: req.session.user,
            expenses: response.data 
        });
    } catch (error) {
        res.render('expenses/index', { 
            user: req.session.user,
            expenses: [],
            error: error.message 
        });
    }
});

app.get('/expenses/new', isAuthenticated, async (req, res) => {
    try {
        const vendors = await axios.get(`${API_URL}/vendors`);
        const orders = await axios.get(`${API_URL}/orders`);
        res.render('expenses/new', { 
            user: req.session.user,
            vendors: vendors.data,
            orders: orders.data 
        });
    } catch (error) {
        res.render('expenses/new', { 
            user: req.session.user,
            vendors: [],
            orders: [],
            error: error.message 
        });
    }
});

// Master Data - Customers
app.get('/customers', isAuthenticated, async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/customers`);
        res.render('customers/index', { 
            user: req.session.user,
            customers: response.data 
        });
    } catch (error) {
        res.render('customers/index', { 
            user: req.session.user,
            customers: [],
            error: error.message 
        });
    }
});

app.get('/customers/new', isAuthenticated, (req, res) => {
    res.render('customers/new', { user: req.session.user });
});

// Master Data - Vendors
app.get('/vendors', isAuthenticated, async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/vendors`);
        res.render('vendors/index', { 
            user: req.session.user,
            vendors: response.data 
        });
    } catch (error) {
        res.render('vendors/index', { 
            user: req.session.user,
            vendors: [],
            error: error.message 
        });
    }
});

app.get('/vendors/new', isAuthenticated, (req, res) => {
    res.render('vendors/new', { user: req.session.user });
});

// Reports
app.get('/reports/profit-loss', isAuthenticated, async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/reports/profit-loss`);
        res.render('reports/profit-loss', { 
            user: req.session.user,
            report: response.data 
        });
    } catch (error) {
        res.render('reports/profit-loss', { 
            user: req.session.user,
            report: null,
            error: error.message 
        });
    }
});

app.get('/reports/balance-sheet', isAuthenticated, async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/reports/balance-sheet`);
        res.render('reports/balance-sheet', { 
            user: req.session.user,
            report: response.data 
        });
    } catch (error) {
        res.render('reports/balance-sheet', { 
            user: req.session.user,
            report: null,
            error: error.message 
        });
    }
});

app.get('/reports/cash-flow', isAuthenticated, async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/reports/cash-flow`);
        res.render('reports/cash-flow', { 
            user: req.session.user,
            report: response.data 
        });
    } catch (error) {
        res.render('reports/cash-flow', { 
            user: req.session.user,
            report: null,
            error: error.message 
        });
    }
});

// General Ledger
app.get('/general-ledger', isAuthenticated, async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/general-ledger`);
        res.render('general-ledger/index', { 
            user: req.session.user,
            entries: response.data 
        });
    } catch (error) {
        res.render('general-ledger/index', { 
            user: req.session.user,
            entries: [],
            error: error.message 
        });
    }
});

// Chart of Accounts
app.get('/chart-of-accounts', isAuthenticated, async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/chart-of-accounts`);
        res.render('chart-of-accounts/index', { 
            user: req.session.user,
            accounts: response.data 
        });
    } catch (error) {
        res.render('chart-of-accounts/index', { 
            user: req.session.user,
            accounts: [],
            error: error.message 
        });
    }
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Frontend server running on http://localhost:${PORT}`);
});