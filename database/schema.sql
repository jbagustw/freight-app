-- Database: freight_forwarding
-- MySQL Database Schema for Freight Forwarding Tol Laut System
-- Created by: Bagus Tri Widiantoro
-- Date: September 2025

CREATE DATABASE IF NOT EXISTS freight_forwarding;
USE freight_forwarding;

-- ==================== MASTER TABLES ====================

-- 1. Customers Table
CREATE TABLE IF NOT EXISTS customers (
    customer_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(200) NOT NULL,
    address TEXT,
    contact_person VARCHAR(100),
    phone VARCHAR(20),
    email VARCHAR(100),
    tax_id VARCHAR(50),
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_customer_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Vendors Table
CREATE TABLE IF NOT EXISTS vendors (
    vendor_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(200) NOT NULL,
    type ENUM('shipping_line', 'trucking', 'warehouse', 'port', 'other') DEFAULT 'other',
    contact VARCHAR(100),
    phone VARCHAR(20),
    email VARCHAR(100),
    tax_id VARCHAR(50),
    bank_account VARCHAR(50),
    bank_name VARCHAR(100),
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_vendor_name (name),
    INDEX idx_vendor_type (type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Chart of Accounts Table
CREATE TABLE IF NOT EXISTS chart_of_accounts (
    account_id INT PRIMARY KEY,
    account_code VARCHAR(20) UNIQUE NOT NULL,
    account_name VARCHAR(100) NOT NULL,
    account_type ENUM('asset', 'liability', 'equity', 'revenue', 'expense') NOT NULL,
    parent_account_id INT,
    is_active BOOLEAN DEFAULT TRUE,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_account_id) REFERENCES chart_of_accounts(account_id),
    INDEX idx_account_code (account_code),
    INDEX idx_account_type (account_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==================== TRANSACTION TABLES ====================

-- 4. Orders Table
CREATE TABLE IF NOT EXISTS orders (
    order_id INT PRIMARY KEY AUTO_INCREMENT,
    order_no VARCHAR(50) UNIQUE,
    customer_id INT NOT NULL,
    route VARCHAR(200) NOT NULL,
    shipment_date DATE NOT NULL,
    cargo_type VARCHAR(100),
    volume DECIMAL(10,2),
    weight DECIMAL(10,2),
    total_amount DECIMAL(15,2) NOT NULL,
    status ENUM('pending', 'processing', 'shipped', 'invoiced', 'completed', 'cancelled') DEFAULT 'pending',
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    created_by INT,
    updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id),
    INDEX idx_order_status (status),
    INDEX idx_order_date (order_date),
    INDEX idx_shipment_date (shipment_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Shipping Instructions Table
CREATE TABLE IF NOT EXISTS shipping_instructions (
    si_id INT PRIMARY KEY AUTO_INCREMENT,
    si_no VARCHAR(50) UNIQUE,
    order_id INT NOT NULL,
    vessel_name VARCHAR(100),
    voyage_no VARCHAR(50),
    port_loading VARCHAR(100),
    port_discharge VARCHAR(100),
    etd DATE,
    eta DATE,
    consignee TEXT,
    notify_party TEXT,
    cargo_description TEXT,
    special_instructions TEXT,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(order_id),
    INDEX idx_si_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. SPKIC Table
CREATE TABLE IF NOT EXISTS spkic (
    spkic_id INT PRIMARY KEY AUTO_INCREMENT,
    spkic_no VARCHAR(50) UNIQUE,
    order_id INT NOT NULL,
    container_no VARCHAR(50),
    seal_no VARCHAR(50),
    container_type VARCHAR(20),
    container_size VARCHAR(10),
    declaration_text TEXT,
    signed_by VARCHAR(100),
    signed_date DATE,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(order_id),
    INDEX idx_spkic_order (order_id),
    INDEX idx_container_no (container_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Invoices Table
CREATE TABLE IF NOT EXISTS invoices (
    invoice_id INT PRIMARY KEY AUTO_INCREMENT,
    invoice_no VARCHAR(50) UNIQUE NOT NULL,
    order_id INT NOT NULL,
    invoice_date DATE NOT NULL,
    due_date DATE NOT NULL,
    subtotal_amount DECIMAL(15,2) NOT NULL,
    tax_amount DECIMAL(15,2) DEFAULT 0,
    discount_amount DECIMAL(15,2) DEFAULT 0,
    total_amount DECIMAL(15,2) NOT NULL,
    status ENUM('draft', 'pending', 'paid', 'overdue', 'cancelled') DEFAULT 'pending',
    payment_terms VARCHAR(50),
    notes TEXT,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(order_id),
    INDEX idx_invoice_status (status),
    INDEX idx_invoice_date (invoice_date),
    INDEX idx_due_date (due_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. Payments Table
CREATE TABLE IF NOT EXISTS payments (
    payment_id INT PRIMARY KEY AUTO_INCREMENT,
    payment_no VARCHAR(50) UNIQUE,
    invoice_id INT NOT NULL,
    payment_date DATE NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    method ENUM('cash', 'bank_transfer', 'check', 'credit_card', 'other') DEFAULT 'bank_transfer',
    reference_no VARCHAR(100),
    bank_name VARCHAR(100),
    status ENUM('pending', 'completed', 'failed', 'cancelled') DEFAULT 'completed',
    notes TEXT,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (invoice_id) REFERENCES invoices(invoice_id),
    INDEX idx_payment_date (payment_date),
    INDEX idx_payment_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 9. Expenses Table
CREATE TABLE IF NOT EXISTS expenses (
    expense_id INT PRIMARY KEY AUTO_INCREMENT,
    expense_no VARCHAR(50) UNIQUE,
    vendor_id INT,
    order_id INT,
    expense_date DATE NOT NULL,
    category ENUM('vessel', 'port', 'trucking', 'warehouse', 'operational', 'administrative', 'other') NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    description TEXT,
    invoice_ref VARCHAR(100),
    status ENUM('pending', 'approved', 'paid', 'cancelled') DEFAULT 'pending',
    payment_date DATE,
    payment_ref VARCHAR(100),
    notes TEXT,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (vendor_id) REFERENCES vendors(vendor_id),
    FOREIGN KEY (order_id) REFERENCES orders(order_id),
    INDEX idx_expense_date (expense_date),
    INDEX idx_expense_category (category),
    INDEX idx_expense_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 10. General Ledger Table
CREATE TABLE IF NOT EXISTS general_ledger (
    gl_id INT PRIMARY KEY AUTO_INCREMENT,
    date DATE NOT NULL,
    account_id INT NOT NULL,
    debit DECIMAL(15,2) DEFAULT 0,
    credit DECIMAL(15,2) DEFAULT 0,
    reference VARCHAR(100),
    description TEXT,
    journal_type ENUM('general', 'sales', 'purchase', 'cash', 'bank') DEFAULT 'general',
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by INT,
    FOREIGN KEY (account_id) REFERENCES chart_of_accounts(account_id),
    INDEX idx_gl_date (date),
    INDEX idx_gl_account (account_id),
    INDEX idx_gl_reference (reference)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 11. Cash & Bank Table
CREATE TABLE IF NOT EXISTS cash_bank (
    cb_id INT PRIMARY KEY AUTO_INCREMENT,
    date DATE NOT NULL,
    type ENUM('in', 'out') NOT NULL,
    source ENUM('payment', 'expense', 'loan', 'capital', 'other') NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    balance DECIMAL(15,2),
    bank_account VARCHAR(50),
    reference VARCHAR(100),
    description TEXT,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cb_date (date),
    INDEX idx_cb_type (type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==================== SUPPORTING TABLES ====================

-- 12. Users Table (for authentication)
CREATE TABLE IF NOT EXISTS users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    email VARCHAR(100),
    role ENUM('admin', 'manager', 'operator', 'viewer') DEFAULT 'operator',
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP NULL,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 13. Audit Log Table
CREATE TABLE IF NOT EXISTS audit_log (
    log_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    action VARCHAR(50),
    table_name VARCHAR(50),
    record_id INT,
    old_values JSON,
    new_values JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    INDEX idx_audit_user (user_id),
    INDEX idx_audit_date (created_date),
    INDEX idx_audit_table (table_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==================== INSERT INITIAL DATA ====================

-- Insert Chart of Accounts
INSERT INTO chart_of_accounts (account_id, account_code, account_name, account_type) VALUES
-- Assets
(1000, '1000', 'Cash and Bank', 'asset'),
(1100, '1100', 'Petty Cash', 'asset'),
(1200, '1200', 'Accounts Receivable', 'asset'),
(1300, '1300', 'Prepaid Expenses', 'asset'),
(1400, '1400', 'Fixed Assets', 'asset'),
(1500, '1500', 'Accumulated Depreciation', 'asset'),

-- Liabilities
(2000, '2000', 'Accounts Payable', 'liability'),
(2100, '2100', 'Accrued Expenses', 'liability'),
(2200, '2200', 'Short-term Loans', 'liability'),
(2300, '2300', 'Tax Payable', 'liability'),
(2400, '2400', 'Long-term Loans', 'liability'),

-- Equity
(3000, '3000', 'Owner\'s Capital', 'equity'),
(3100, '3100', 'Retained Earnings', 'equity'),
(3200, '3200', 'Current Year Earnings', 'equity'),

-- Revenue
(4000, '4000', 'Freight Revenue', 'revenue'),
(4100, '4100', 'Handling Revenue', 'revenue'),
(4200, '4200', 'Documentation Revenue', 'revenue'),
(4300, '4300', 'Other Revenue', 'revenue'),

-- Expenses
(5000, '5000', 'Cost of Goods Sold', 'expense'),
(5100, '5100', 'Vessel Operating Costs', 'expense'),
(5200, '5200', 'Port Charges', 'expense'),
(5300, '5300', 'Trucking Expenses', 'expense'),
(5400, '5400', 'Warehouse Expenses', 'expense'),
(5500, '5500', 'Staff Salaries', 'expense'),
(5600, '5600', 'Office Expenses', 'expense'),
(5700, '5700', 'Marketing Expenses', 'expense'),
(5800, '5800', 'Depreciation Expense', 'expense'),
(5900, '5900', 'Other Expenses', 'expense');

-- Insert sample admin user (password: admin123 - should be hashed in production)
INSERT INTO users (username, password_hash, full_name, email, role) VALUES
('admin', '$2b$10$YourHashedPasswordHere', 'Administrator', 'admin@freight.com', 'admin'),
('manager', '$2b$10$YourHashedPasswordHere', 'Manager User', 'manager@freight.com', 'manager'),
('operator', '$2b$10$YourHashedPasswordHere', 'Operator User', 'operator@freight.com', 'operator');

-- Insert sample customers
INSERT INTO customers (name, address, contact_person, phone, email) VALUES
('PT. Nusantara Logistics', 'Jl. Tanjung Priok No. 1, Jakarta', 'Budi Santoso', '021-4301234', 'budi@nusantara.co.id'),
('CV. Maritim Jaya', 'Jl. Pelabuhan No. 45, Surabaya', 'Siti Rahayu', '031-7654321', 'siti@maritimjaya.com'),
('PT. Global Shipping Indonesia', 'Jl. Kemang Raya No. 88, Jakarta', 'John Doe', '021-7891234', 'john@globalshipping.id');

-- Insert sample vendors
INSERT INTO vendors (name, type, contact, phone, email) VALUES
('PT. Pelni', 'shipping_line', 'Ahmad Yani', '021-6334567', 'ahmad@pelni.co.id'),
('PT. Samudera Indonesia', 'shipping_line', 'Dewi Lestari', '021-6901234', 'dewi@samudera.id'),
('PT. Trucking Express', 'trucking', 'Rudi Hartono', '031-8234567', 'rudi@truckingexpress.com'),
('Pelabuhan Tanjung Priok', 'port', 'Bagus Prakoso', '021-4353637', 'bagus@priokport.co.id');

-- Create triggers for auto-generating document numbers
DELIMITER $$

CREATE TRIGGER before_insert_order
BEFORE INSERT ON orders
FOR EACH ROW
BEGIN
    IF NEW.order_no IS NULL THEN
        SET NEW.order_no = CONCAT('ORD-', DATE_FORMAT(NOW(), '%Y%m'), '-', LPAD((SELECT COUNT(*) + 1 FROM orders WHERE YEAR(order_date) = YEAR(NOW())), 4, '0'));
    END IF;
END$$

CREATE TRIGGER before_insert_si
BEFORE INSERT ON shipping_instructions
FOR EACH ROW
BEGIN
    IF NEW.si_no IS NULL THEN
        SET NEW.si_no = CONCAT('SI-', DATE_FORMAT(NOW(), '%Y%m'), '-', LPAD((SELECT COUNT(*) + 1 FROM shipping_instructions WHERE YEAR(created_date) = YEAR(NOW())), 4, '0'));
    END IF;
END$$

CREATE TRIGGER before_insert_spkic
BEFORE INSERT ON spkic
FOR EACH ROW
BEGIN
    IF NEW.spkic_no IS NULL THEN
        SET NEW.spkic_no = CONCAT('SPKIC-', DATE_FORMAT(NOW(), '%Y%m'), '-', LPAD((SELECT COUNT(*) + 1 FROM spkic WHERE YEAR(created_date) = YEAR(NOW())), 4, '0'));
    END IF;
END$$

CREATE TRIGGER before_insert_payment
BEFORE INSERT ON payments
FOR EACH ROW
BEGIN
    IF NEW.payment_no IS NULL THEN
        SET NEW.payment_no = CONCAT('PAY-', DATE_FORMAT(NOW(), '%Y%m'), '-', LPAD((SELECT COUNT(*) + 1 FROM payments WHERE YEAR(payment_date) = YEAR(NOW())), 4, '0'));
    END IF;
END$$

CREATE TRIGGER before_insert_expense
BEFORE INSERT ON expenses
FOR EACH ROW
BEGIN
    IF NEW.expense_no IS NULL THEN
        SET NEW.expense_no = CONCAT('EXP-', DATE_FORMAT(NOW(), '%Y%m'), '-', LPAD((SELECT COUNT(*) + 1 FROM expenses WHERE YEAR(expense_date) = YEAR(NOW())), 4, '0'));
    END IF;
END$$

DELIMITER ;

-- Create views for reporting
CREATE OR REPLACE VIEW v_order_summary AS
SELECT 
    o.order_id,
    o.order_no,
    c.name as customer_name,
    o.route,
    o.shipment_date,
    o.total_amount,
    o.status,
    CASE 
        WHEN si.si_id IS NOT NULL AND sp.spkic_id IS NOT NULL THEN 'Complete'
        WHEN si.si_id IS NOT NULL OR sp.spkic_id IS NOT NULL THEN 'Partial'
        ELSE 'Pending'
    END as document_status,
    CASE 
        WHEN i.invoice_id IS NOT NULL THEN i.invoice_no
        ELSE NULL
    END as invoice_no,
    i.status as invoice_status
FROM orders o
LEFT JOIN customers c ON o.customer_id = c.customer_id
LEFT JOIN shipping_instructions si ON o.order_id = si.order_id
LEFT JOIN spkic sp ON o.order_id = sp.order_id
LEFT JOIN invoices i ON o.order_id = i.order_id;

CREATE OR REPLACE VIEW v_receivable_summary AS
SELECT 
    c.customer_id,
    c.name as customer_name,
    COUNT(DISTINCT i.invoice_id) as total_invoices,
    SUM(i.total_amount) as total_invoiced,
    SUM(COALESCE(p.paid_amount, 0)) as total_paid,
    SUM(i.total_amount) - SUM(COALESCE(p.paid_amount, 0)) as outstanding_amount
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id
LEFT JOIN invoices i ON o.order_id = i.order_id
LEFT JOIN (
    SELECT invoice_id, SUM(amount) as paid_amount
    FROM payments
    WHERE status = 'completed'
    GROUP BY invoice_id
) p ON i.invoice_id = p.invoice_id
WHERE i.invoice_id IS NOT NULL
GROUP BY c.customer_id, c.name;

-- Grant permissions (adjust as needed for production)
-- GRANT ALL PRIVILEGES ON freight_forwarding.* TO 'freight_user'@'localhost' IDENTIFIED BY 'YourSecurePassword';
-- FLUSH PRIVILEGES;

-- Database setup complete
SELECT 'Database freight_forwarding created successfully!' as Status;