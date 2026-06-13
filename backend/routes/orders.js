const express = require('express');
const router = express.Router();

router.post('/', async (req, res) => {
  const pool = req.app.locals.pool;
  const redis = req.app.locals.redis;
  const { sessionId, customerName, customerEmail, customerAddress } = req.body;

  if (!sessionId || !customerName || !customerEmail || !customerAddress) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const cartData = await redis.get(`cart:${sessionId}`);
  if (!cartData) return res.status(400).json({ error: 'Cart is empty' });

  const cart = JSON.parse(cartData);
  if (cart.items.length === 0) return res.status(400).json({ error: 'Cart is empty' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let total = 0;
    const itemsWithPrice = [];

    for (const item of cart.items) {
      const result = await client.query('SELECT * FROM products WHERE id = $1 FOR UPDATE', [item.productId]);
      if (result.rows.length === 0) throw new Error(`Product ${item.productId} not found`);
      const product = result.rows[0];
      if (product.stock < item.quantity) throw new Error(`Insufficient stock for ${product.name}`);
      total += parseFloat(product.price) * item.quantity;
      itemsWithPrice.push({ ...item, price: product.price, name: product.name });
    }

    const orderResult = await client.query(
      'INSERT INTO orders (session_id, customer_name, customer_email, customer_address, total, status) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [sessionId, customerName, customerEmail, customerAddress, total.toFixed(2), 'confirmed']
    );
    const order = orderResult.rows[0];

    for (const item of itemsWithPrice) {
      await client.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1,$2,$3,$4)',
        [order.id, item.productId, item.quantity, item.price]
      );
      await client.query(
        'UPDATE products SET stock = stock - $1 WHERE id = $2',
        [item.quantity, item.productId]
      );
    }

    await client.query('COMMIT');
    await redis.del(`cart:${sessionId}`);

    res.status(201).json({ message: 'Order placed successfully', order, items: itemsWithPrice });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

router.get('/:id', async (req, res) => {
  const pool = req.app.locals.pool;
  try {
    const orderResult = await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id]);
    if (orderResult.rows.length === 0) return res.status(404).json({ error: 'Order not found' });

    const itemsResult = await pool.query(
      `SELECT oi.*, p.name, p.image_url FROM order_items oi
       JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = $1`,
      [req.params.id]
    );

    res.json({ order: orderResult.rows[0], items: itemsResult.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
