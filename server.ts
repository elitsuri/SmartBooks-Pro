import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import Database from 'better-sqlite3';
import PDFDocument from 'pdfkit';
import fs from 'fs';

// --- Database Setup ---
const db = new Database('smartbooks.db');
db.pragma('journal_mode = WAL');

// Initialize Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS businesses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    tax_id TEXT NOT NULL,
    address TEXT,
    email TEXT,
    phone TEXT,
    vat_rate REAL DEFAULT 17.0,
    invoice_counter INTEGER DEFAULT 0,
    receipt_counter INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    tax_id TEXT,
    email TEXT,
    phone TEXT,
    address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (business_id) REFERENCES businesses(id)
  );

  CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    customer_id INTEGER NOT NULL,
    type TEXT NOT NULL, -- 'invoice', 'receipt', 'credit'
    number INTEGER NOT NULL,
    issue_date DATETIME NOT NULL,
    subtotal REAL NOT NULL,
    vat_amount REAL NOT NULL,
    total REAL NOT NULL,
    payment_method TEXT, -- 'cash', 'credit_card', 'transfer', 'check'
    status TEXT DEFAULT 'issued', -- 'issued', 'cancelled', 'paid'
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (business_id) REFERENCES businesses(id),
    FOREIGN KEY (customer_id) REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS document_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id INTEGER NOT NULL,
    description TEXT NOT NULL,
    quantity REAL NOT NULL,
    unit_price REAL NOT NULL,
    total REAL NOT NULL,
    FOREIGN KEY (document_id) REFERENCES documents(id)
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    description TEXT NOT NULL,
    amount REAL NOT NULL,
    vat_amount REAL NOT NULL,
    date DATETIME NOT NULL,
    category TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (business_id) REFERENCES businesses(id)
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    user_id TEXT,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id INTEGER,
    old_data TEXT,
    new_data TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (business_id) REFERENCES businesses(id)
  );
`);

// Seed initial business if empty
const businessCount = db.prepare('SELECT COUNT(*) as count FROM businesses').get() as { count: number };
if (businessCount.count === 0) {
  db.prepare('INSERT INTO businesses (name, tax_id, address, email, phone) VALUES (?, ?, ?, ?, ?)').run(
    'סמארטבוקס פרו בע"מ', '512345678', 'הרצל 10, תל אביב', 'office@smartbooks.co.il', '03-1234567'
  );
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // --- Business Settings ---
  app.get('/api/business', (req, res) => {
    const business = db.prepare('SELECT * FROM businesses LIMIT 1').get();
    res.json(business);
  });

  app.put('/api/business', (req, res) => {
    const { name, tax_id, address, email, phone, vat_rate } = req.body;
    db.prepare(`
      UPDATE businesses 
      SET name = ?, tax_id = ?, address = ?, email = ?, phone = ?, vat_rate = ?
      WHERE id = 1
    `).run(name, tax_id, address, email, phone, vat_rate);
    
    db.prepare(`
      INSERT INTO audit_logs (business_id, action, entity_type, entity_id, new_data)
      VALUES (1, 'UPDATE', 'BUSINESS', 1, ?)
    `).run(JSON.stringify(req.body));

    res.json({ success: true });
  });

  // --- Audit Logs ---
  app.get('/api/audit-logs', (req, res) => {
    const logs = db.prepare(`
      SELECT a.*, b.name as business_name 
      FROM audit_logs a 
      JOIN businesses b ON a.business_id = b.id 
      ORDER BY a.timestamp DESC 
      LIMIT 100
    `).all();
    res.json(logs);
  });

  // --- Document Cancellation (Credit Note) ---
  app.post('/api/documents/:id/cancel', (req, res) => {
    const { id } = req.params;
    const originalDoc = db.prepare('SELECT * FROM documents WHERE id = ?').get(id) as any;
    
    if (!originalDoc) return res.status(404).json({ error: 'Document not found' });
    if (originalDoc.status === 'cancelled') return res.status(400).json({ error: 'Document already cancelled' });

    const transaction = db.transaction(() => {
      // 1. Mark original as cancelled
      db.prepare('UPDATE documents SET status = ? WHERE id = ?').run('cancelled', id);

      // 2. Create Credit Note (Negative Invoice)
      db.prepare('UPDATE businesses SET invoice_counter = invoice_counter + 1 WHERE id = ?').run(originalDoc.business_id);
      const business = db.prepare('SELECT invoice_counter FROM businesses WHERE id = ?').get(originalDoc.business_id) as any;
      const creditNumber = business.invoice_counter;

      const creditResult = db.prepare(`
        INSERT INTO documents (business_id, customer_id, type, number, issue_date, subtotal, vat_amount, total, notes, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        originalDoc.business_id, 
        originalDoc.customer_id, 
        'credit', 
        creditNumber, 
        new Date().toISOString(), 
        -originalDoc.subtotal, 
        -originalDoc.vat_amount, 
        -originalDoc.total, 
        `ביטול חשבונית מס #${originalDoc.number}`,
        'issued'
      );

      const creditId = creditResult.lastInsertRowid;

      // 3. Copy items with negative values
      const items = db.prepare('SELECT * FROM document_items WHERE document_id = ?').all();
      const insertItem = db.prepare(`
        INSERT INTO document_items (document_id, description, quantity, unit_price, total)
        VALUES (?, ?, ?, ?, ?)
      `);
      for (const item of items as any[]) {
        insertItem.run(creditId, `ביטול: ${item.description}`, item.quantity, -item.unit_price, -item.total);
      }

      // 4. Audit
      db.prepare(`
        INSERT INTO audit_logs (business_id, action, entity_type, entity_id, old_data, new_data)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(originalDoc.business_id, 'CANCEL', 'invoice', id, JSON.stringify({ original: id }), JSON.stringify({ credit: creditId }));

      return { id: creditId, number: creditNumber };
    });

    try {
      const result = transaction();
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Auth Mock (for demo purposes, assumes single user/business context)
  app.get('/api/me', (req, res) => {
    const business = db.prepare('SELECT * FROM businesses LIMIT 1').get();
    res.json({ user: { id: '1', name: 'מנהל מערכת' }, business });
  });

  // Customers
  app.get('/api/customers', (req, res) => {
    const customers = db.prepare('SELECT * FROM customers ORDER BY name ASC').all();
    res.json(customers);
  });

  app.post('/api/customers', (req, res) => {
    const { name, tax_id, email, phone, address, business_id } = req.body;
    const result = db.prepare('INSERT INTO customers (name, tax_id, email, phone, address, business_id) VALUES (?, ?, ?, ?, ?, ?)').run(
      name, tax_id, email, phone, address, business_id
    );
    res.json({ id: result.lastInsertRowid });
  });

  // Documents (Invoices/Receipts)
  app.get('/api/documents', (req, res) => {
    const docs = db.prepare(`
      SELECT d.*, c.name as customer_name 
      FROM documents d 
      JOIN customers c ON d.customer_id = c.id 
      ORDER BY d.issue_date DESC, d.number DESC
    `).all();
    res.json(docs);
  });

  app.post('/api/documents', (req, res) => {
    const { business_id, customer_id, type, items, notes, issue_date, payment_method } = req.body;
    
    const transaction = db.transaction(() => {
      // 1. Get business and increment counter
      const business = db.prepare('SELECT * FROM businesses WHERE id = ?').get(business_id) as any;
      const counterField = type === 'invoice' ? 'invoice_counter' : 'receipt_counter';
      db.prepare(`UPDATE businesses SET ${counterField} = ${counterField} + 1 WHERE id = ?`).run(business_id);
      
      const updatedBusiness = db.prepare(`SELECT ${counterField} FROM businesses WHERE id = ?`).get(business_id) as any;
      const docNumber = updatedBusiness[counterField];

      // 2. Calculate totals
      let subtotal = 0;
      items.forEach((item: any) => {
        subtotal += item.quantity * item.unit_price;
      });
      const vatRate = business.vat_rate / 100; 
      const vatAmount = subtotal * vatRate;
      const total = subtotal + vatAmount;

      // 3. Create document with payment method
      const docResult = db.prepare(`
        INSERT INTO documents (business_id, customer_id, type, number, issue_date, subtotal, vat_amount, total, notes, payment_method)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(business_id, customer_id, type, docNumber, issue_date || new Date().toISOString(), subtotal, vatAmount, total, notes, payment_method);
      
      const docId = docResult.lastInsertRowid;

      // 4. Create items
      const insertItem = db.prepare(`
        INSERT INTO document_items (document_id, description, quantity, unit_price, total)
        VALUES (?, ?, ?, ?, ?)
      `);
      for (const item of items) {
        insertItem.run(docId, item.description, item.quantity, item.unit_price, item.quantity * item.unit_price);
      }

      // 5. Audit Log
      db.prepare(`
        INSERT INTO audit_logs (business_id, action, entity_type, entity_id, new_data)
        VALUES (?, ?, ?, ?, ?)
      `).run(business_id, 'CREATE', type, docId, JSON.stringify({ number: docNumber, total }));

      return { id: docId, number: docNumber };
    });

    try {
      const result = transaction();
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // PDF Generation
  app.get('/api/pdf/:type/:id', (req, res) => {
    const { type, id } = req.params;
    const docData = db.prepare(`
      SELECT d.*, c.name as customer_name, c.address as customer_address, c.tax_id as customer_tax_id,
             b.name as business_name, b.tax_id as business_tax_id, b.address as business_address, b.phone as business_phone
      FROM documents d
      JOIN customers c ON d.customer_id = c.id
      JOIN businesses b ON d.business_id = b.id
      WHERE d.id = ?
    `).get(id) as any;

    if (!docData) return res.status(404).send('Document not found');

    const items = db.prepare('SELECT * FROM document_items WHERE document_id = ?').all();

    const pdf = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${type}_${docData.number}.pdf"`);
    pdf.pipe(res);

    // PDF Content - Official Layout
    const drawLine = (yPos: number) => pdf.moveTo(50, yPos).lineTo(550, yPos).strokeColor('#e2e8f0').lineWidth(1).stroke();

    // Header
    pdf.fillColor('#1e293b').fontSize(24).text(docData.business_name, { align: 'right' });
    pdf.fillColor('#64748b').fontSize(10).text(`ח.פ/ע.מ: ${docData.business_tax_id}`, { align: 'right' });
    pdf.text(docData.business_address, { align: 'right' });
    pdf.text(`טלפון: ${docData.business_phone || ''}`, { align: 'right' });
    pdf.moveDown();

    drawLine(120);

    // Document Title
    const title = docData.type === 'invoice' ? 'חשבונית מס' : (docData.type === 'credit' ? 'חשבונית מס זיכוי' : 'קבלה');
    pdf.fillColor('#0f172a').fontSize(20).text(title, 50, 140, { align: 'center' });
    pdf.fontSize(12).text(`מספר מסמך: ${docData.number}`, { align: 'center' });
    pdf.fillColor('#64748b').text(`תאריך הפקה: ${new Date(docData.issue_date).toLocaleDateString('he-IL')}`, { align: 'center' });
    
    // Customer Info Box
    pdf.rect(300, 200, 250, 80).fillAndStroke('#f8fafc', '#e2e8f0');
    pdf.fillColor('#1e293b').fontSize(11).text('לכבוד:', 310, 210, { align: 'right' });
    pdf.fontSize(13).text(docData.customer_name, 310, 225, { align: 'right', width: 230 });
    pdf.fillColor('#64748b').fontSize(10).text(docData.customer_address || '', 310, 245, { align: 'right', width: 230 });
    if (docData.customer_tax_id) pdf.text(`ח.פ/ת.ז: ${docData.customer_tax_id}`, 310, 260, { align: 'right' });

    if (docData.payment_method) {
      const methods: any = { transfer: 'העברה בנקאית', cash: 'מזומן', credit_card: 'כרטיס אשראי', check: 'צ׳ק' };
      pdf.fillColor('#1e293b').fontSize(10).text(`אמצעי תשלום: ${methods[docData.payment_method] || docData.payment_method}`, 50, 260, { align: 'left' });
    }

    // Table Header
    const tableTop = 320;
    pdf.fillColor('#475569').fontSize(10);
    pdf.text('תיאור השירות / מוצר', 350, tableTop, { width: 200, align: 'right' });
    pdf.text('כמות', 280, tableTop, { width: 50, align: 'center' });
    pdf.text('מחיר יחידה', 180, tableTop, { width: 80, align: 'center' });
    pdf.text('סה"כ', 50, tableTop, { width: 100, align: 'left' });
    
    drawLine(tableTop + 15);

    let y = tableTop + 25;
    pdf.fillColor('#1e293b').fontSize(11);
    items.forEach((item: any) => {
      pdf.text(item.description, 350, y, { width: 200, align: 'right' });
      pdf.text(item.quantity.toString(), 280, y, { width: 50, align: 'center' });
      pdf.text(item.unit_price.toLocaleString('he-IL', { minimumFractionDigits: 2 }), 180, y, { width: 80, align: 'center' });
      pdf.text(item.total.toLocaleString('he-IL', { minimumFractionDigits: 2 }), 50, y, { width: 100, align: 'left' });
      y += 25;
      
      if (y > 700) { pdf.addPage(); y = 50; }
    });

    drawLine(y);
    y += 20;

    // Totals
    const rightLabelX = 150;
    const valueX = 50;
    
    pdf.fillColor('#64748b').fontSize(11);
    pdf.text('סה"כ לפני מע"מ:', rightLabelX, y, { width: 100, align: 'right' });
    pdf.fillColor('#1e293b').text(docData.subtotal.toLocaleString('he-IL', { minimumFractionDigits: 2 }), valueX, y, { width: 100, align: 'left' });
    
    y += 20;
    pdf.fillColor('#64748b').text(`מע"מ (17%):`, rightLabelX, y, { width: 100, align: 'right' });
    pdf.fillColor('#1e293b').text(docData.vat_amount.toLocaleString('he-IL', { minimumFractionDigits: 2 }), valueX, y, { width: 100, align: 'left' });
    
    y += 30;
    pdf.rect(50, y - 10, 500, 40).fill('#f1f5f9');
    pdf.fillColor('#0f172a').fontSize(14).text('סה"כ לתשלום:', rightLabelX, y, { width: 100, align: 'right' });
    pdf.text(`₪ ${docData.total.toLocaleString('he-IL', { minimumFractionDigits: 2 })}`, valueX, y, { width: 100, align: 'left' });

    // Footer
    pdf.fontSize(9).fillColor('#94a3b8').text('הופק באמצעות SmartBooks Pro - מערכת הנהלת חשבונות חכמה', 50, 750, { align: 'center' });

    pdf.end();
  });

  // Expenses
  app.get('/api/expenses', (req, res) => {
    const expenses = db.prepare('SELECT * FROM expenses ORDER BY date DESC').all();
    res.json(expenses);
  });

  app.post('/api/expenses', (req, res) => {
    const { business_id, description, amount, vat_amount, date, category } = req.body;
    const result = db.prepare('INSERT INTO expenses (business_id, description, amount, vat_amount, date, category) VALUES (?, ?, ?, ?, ?, ?)').run(
      business_id, description, amount, vat_amount, date, category
    );
    res.json({ id: result.lastInsertRowid });
  });

  // Reports
  app.get('/api/reports/summary', (req, res) => {
    const income = db.prepare("SELECT SUM(total) as total, SUM(vat_amount) as vat FROM documents WHERE type = 'invoice'").get() as any;
    const expenses = db.prepare("SELECT SUM(amount) as total, SUM(vat_amount) as vat FROM expenses").get() as any;
    res.json({
      income: income.total || 0,
      incomeVat: income.vat || 0,
      expenses: expenses.total || 0,
      expensesVat: expenses.vat || 0,
      profit: (income.total || 0) - (expenses.total || 0)
    });
  });

  // Vite Integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SmartBooks Pro Server running on http://localhost:${PORT}`);
  });
}

startServer();
