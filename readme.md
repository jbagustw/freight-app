# Freight Forwarding Tol Laut Management System

Sistem manajemen untuk pencatatan transaksi, invoice, dan pembayaran freight forwarding jalur tol laut.

## 📋 Fitur Utama

- **Order Management**: Pengelolaan order pengiriman barang
- **Dokumen Operasional**: Shipping Instruction (SI) dan SPKIC
- **Invoice Management**: Pembuatan invoice otomatis setelah dokumen lengkap
- **Payment Tracking**: Monitoring pembayaran dan piutang
- **Expense Management**: Pencatatan biaya operasional
- **Financial Reports**: Laporan Laba Rugi, Neraca, dan Arus Kas
- **General Ledger**: Posting otomatis ke buku besar
- **Master Data**: Pengelolaan data customer dan vendor

## 🚀 Teknologi yang Digunakan

- **Frontend**: Node.js, Express, EJS, Bootstrap 5
- **Backend API**: Node.js, Express, RESTful API
- **Database**: MySQL
- **Authentication**: Express Session (dapat di-upgrade ke JWT)

## 📁 Struktur Folder

```
freight-forwarding/
├── frontend/
│   ├── app.js                 # Main frontend server
│   ├── package.json
│   ├── .env
│   ├── views/                 # EJS templates
│   │   ├── layout.ejs
│   │   ├── login.ejs
│   │   ├── dashboard.ejs
│   │   ├── orders/
│   │   ├── invoices/
│   │   ├── payments/
│   │   └── reports/
│   └── public/                # Static files
│       ├── css/
│       ├── js/
│       └── images/
├── backend/
│   ├── server.js              # Main API server
│   ├── package.json
│   ├── .env
│   ├── config/
│   │   └── database.js
│   ├── routes/
│   ├── controllers/
│   ├── models/
│   └── middleware/
└── database/
    └── schema.sql             # Database schema
```

## 🛠️ Instalasi & Setup

### Prerequisites

- Node.js v14+ 
- MySQL 5.7+ atau MariaDB 10.3+
- NPM atau Yarn

### Step 1: Clone Repository

```bash
git clone https://github.com/yourusername/freight-forwarding.git
cd freight-forwarding
```

### Step 2: Setup Database

1. Login ke MySQL:
```bash
mysql -u root -p
```

2. Jalankan script database:
```bash
source database/schema.sql
```

### Step 3: Setup Backend API

```bash
cd backend
npm install
cp .env.example .env
# Edit .env dengan konfigurasi database Anda
npm start
```

Backend API akan berjalan di `http://localhost:3001`

### Step 4: Setup Frontend

```bash
cd frontend
npm install
cp .env.example .env
# Edit .env sesuai kebutuhan
npm start
```

Frontend akan berjalan di `http://localhost:3000`

### Step 5: Login

Akses `http://localhost:3000` dan login dengan:
- Username: `admin`
- Password: `admin123`

## 📖 API Documentation

### Base URL
```
http://localhost:3001/api
```

### Endpoints

#### Customers
- `GET /api/customers` - Get all customers
- `GET /api/customers/:id` - Get customer by ID
- `POST /api/customers` - Create new customer
- `PUT /api/customers/:id` - Update customer

#### Orders
- `GET /api/orders` - Get all orders
- `GET /api/orders/:id` - Get order by ID
- `POST /api/orders` - Create new order

#### Invoices
- `GET /api/invoices` - Get all invoices
- `POST /api/invoices` - Create invoice (requires SI & SPKIC)
- `GET /api/invoices/unpaid` - Get unpaid invoices

#### Payments
- `GET /api/payments` - Get all payments
- `POST /api/payments` - Record payment

#### Reports
- `GET /api/reports/profit-loss` - Profit & Loss report
- `GET /api/reports/balance-sheet` - Balance Sheet
- `GET /api/reports/cash-flow` - Cash Flow statement

## 🔄 Workflow Sistem

1. **Create Order**: Customer membuat order pengiriman
2. **Generate SI**: Buat Shipping Instruction untuk order
3. **Generate SPKIC**: Buat dokumen SPKIC
4. **Create Invoice**: Setelah SI & SPKIC lengkap, buat invoice
5. **Payment**: Catat pembayaran dari customer
6. **Expense**: Catat biaya operasional ke vendor
7. **Reports**: Lihat laporan keuangan yang ter-generate otomatis

## 🔐 Security Features

- Password hashing dengan bcrypt
- Session management
- Input validation
- SQL injection prevention dengan prepared statements
- XSS protection
- CORS configuration
- Rate limiting (optional)

## 📊 Laporan yang Tersedia

### 1. Laporan Laba Rugi
- Pendapatan dari freight forwarding
- Biaya operasional
- Laba/rugi bersih

### 2. Neraca
- Aset (Kas, Piutang, Aset Tetap)
- Kewajiban (Hutang, Pinjaman)
- Ekuitas (Modal, Laba Ditahan)

### 3. Arus Kas
- Kas masuk dari pembayaran
- Kas keluar untuk biaya
- Saldo kas

## 🎯 Business Rules

1. **Invoice Generation**: Invoice hanya bisa dibuat jika dokumen SI dan SPKIC sudah lengkap
2. **Payment**: Pembayaran otomatis update status invoice dan posting ke General Ledger
3. **Auto Posting**: Semua transaksi otomatis di-posting ke General Ledger
4. **Document Numbering**: Nomor dokumen di-generate otomatis dengan format:
   - Order: `ORD-YYYYMM-XXXX`
   - Invoice: `INV-timestamp`
   - SI: `SI-YYYYMM-XXXX`
   - SPKIC: `SPKIC-YYYYMM-XXXX`

## 🛠️ Development

### Running in Development Mode

Frontend:
```bash
cd frontend
npm run dev
```

Backend:
```bash
cd backend
npm run dev
```

### Testing

```bash
npm test
```

### Database Migration

Untuk update schema database:
```bash
mysql -u root -p freight_forwarding < database/migrations/update_v1.1.sql
```

## 📝 Environment Variables

### Frontend (.env)
```env
PORT=3000
SESSION_SECRET=your-secret-key
API_URL=http://localhost:3001/api
```

### Backend (.env)
```env
API_PORT=3001
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=freight_forwarding
JWT_SECRET=your-jwt-secret
```

## 🐛 Troubleshooting

### Database Connection Error
- Pastikan MySQL service berjalan
- Check kredensial di file .env
- Pastikan database `freight_forwarding` sudah dibuat

### Port Already in Use
- Ganti port di file .env
- Atau stop service yang menggunakan port tersebut

### Session Not Working
- Clear browser cookies
- Restart server
- Check SESSION_SECRET di .env

## 📱 Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## 👥 Tim Development

- **Developer**: Bagus Tri Widiantoro, S.Kom.
- **Client**: Adrian Hutomo
- **Created**: 1 September 2025

## 📄 License

This project is proprietary software. All rights reserved.

## 📞 Support

Untuk support dan pertanyaan, hubungi:
- Email: support@freightforwarding.com
- Phone: +62 XXX XXXX XXXX

## 🚀 Deployment

### Production Deployment

1. **Setup Server**
   - Install Node.js, MySQL
   - Setup Nginx as reverse proxy
   - Configure SSL certificate

2. **Deploy Backend**
```bash
cd backend
npm install --production
pm2 start server.js --name freight-api
```

3. **Deploy Frontend**
```bash
cd frontend
npm install --production
pm2 start app.js --name freight-frontend
```

4. **Nginx Configuration**
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    location /api {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## 📈 Future Enhancements

- [ ] JWT Authentication menggantikan session
- [ ] Multi-language support
- [ ] Email notifications
- [ ] PDF generation untuk invoice
- [ ] Mobile app version
- [ ] Real-time tracking
- [ ] Integration dengan sistem pelabuhan
- [ ] Advanced analytics dashboard
- [ ] Audit trail lengkap
- [ ] Backup automation

## 🔄 Version History

- **v1.0.0** (September 2025) - Initial release
  - Basic CRUD operations
  - Financial reporting
  - Document management

---

**Copyright © 2025 Freight Forwarding Tol Laut System. All rights reserved.**