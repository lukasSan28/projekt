const express = require('express');
const mysql = require('mysql2/promise'); // použijeme Promise verziu!
const cors = require('cors');
const path = require('path');

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

let db;

mysql.createConnection({
    host: 'db',
    user: 'root',
    password: 'rootpassword',
    database: 'food_ordering'
}).then((connection) => {
    db = connection;
    console.log('✅ Pripojené k databáze!');
    startServer();
}).catch(err => {
    console.error('❌ Chyba pri pripojení k databáze:', err);
    process.exit(1);
});

function startServer() {
    // MENU
    app.get('/menu', async (req, res) => {
        try {
            const [rows] = await db.query('SELECT * FROM menu');
            res.json(rows);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // ALERGÉNY PRE JEDLO
    app.get('/allergens/:menuId', async (req, res) => {
        const menuId = req.params.menuId;
        const sql = `
            SELECT a.allergen_name FROM allergens a
            JOIN menu_allergens ma ON a.id = ma.allergen_id
            WHERE ma.food_id = ?
        `;
        try {
            const [rows] = await db.query(sql, [menuId]);
            res.json(rows);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // VŠETKY ALERGÉNY
    app.get('/allergens', async (req, res) => {
        try {
            const [rows] = await db.query('SELECT * FROM allergens');
            res.json(rows);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // OBJEDNÁVKY
    app.get('/orders', async (req, res) => {
        const sql = `
            SELECT o.id as order_id, o.status, u.name, u.phone_number, u.address,
                   m.food_name, m.price, oi.quantity
            FROM orders o
            JOIN users u ON o.user_id = u.id
            JOIN order_items oi ON o.id = oi.order_id
            JOIN menu m ON oi.food_id = m.id
            ORDER BY o.id DESC
        `;

        try {
            const [rows] = await db.query(sql);

            const orders = {};
            rows.forEach(row => {
                if (!orders[row.order_id]) {
                    orders[row.order_id] = {
                        id: row.order_id,
                        name: row.name,
                        phone: row.phone_number,
                        address: row.address,
                        status: row.status,
                        items: []
                    };
                }
                orders[row.order_id].items.push({
                    food_name: row.food_name,
                    price: row.price,
                    quantity: row.quantity
                });
            });

            res.json(Object.values(orders));
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // ZMENA STAVU
    app.put('/order/:id/status', async (req, res) => {
        const { status } = req.body;
        const orderId = req.params.id;

        try {
            await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);
            res.json({ success: true });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // VYTVORENIE OBJEDNÁVKY
    app.post('/order', async (req, res) => {
        const { name, phone, address, items } = req.body;

        try {
            await db.beginTransaction();

            const [userResult] = await db.query(
                'INSERT INTO users (name, phone_number, address) VALUES (?, ?, ?)',
                [name, phone, address]
            );
            const userId = userResult.insertId;

            const [orderResult] = await db.query(
                'INSERT INTO orders (user_id, status) VALUES (?, ?)',
                [userId, 'Nová']
            );
            const orderId = orderResult.insertId;

            for (const item of items) {
                await db.query(
                    'INSERT INTO order_items (order_id, food_id, quantity) VALUES (?, ?, ?)',
                    [orderId, item.menu_id, item.quantity]
                );
            }

            await db.commit();
            res.json({ success: true });

        } catch (err) {
            await db.rollback();
            res.status(500).json({ error: err.message });
        }
    });

    // SPUSTENIE
    app.listen(5000, () => {
        console.log('🚀 Server beží na http://localhost:5000');
    });
}
