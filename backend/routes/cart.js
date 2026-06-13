const express = require('express');
const router = express.Router();

const CART_TTL = 86400; // 24 hours

async function getCart(redis, sessionId) {
  const data = await redis.get(`cart:${sessionId}`);
  return data ? JSON.parse(data) : { items: [] };
}

async function saveCart(redis, sessionId, cart) {
  await redis.set(`cart:${sessionId}`, JSON.stringify(cart), 'EX', CART_TTL);
}

router.get('/:sessionId', async (req, res) => {
  const redis = req.app.locals.redis;
  const pool = req.app.locals.pool;
  try {
    const cart = await getCart(redis, req.params.sessionId);
    if (cart.items.length === 0) return res.json({ items: [], total: 0 });
    const ids = cart.items.map(i => i.productId);
    const result = await pool.query('SELECT * FROM products WHERE id = ANY($1)', [ids]);
    const productsMap = Object.fromEntries(result.rows.map(p => [p.id, p]));
    const enriched = cart.items.map(item => ({
      ...item,
      product: productsMap[item.productId] || null,
    }));
    const total = enriched.reduce((sum, i) => sum + (i.product?.price || 0) * i.quantity, 0);
    res.json({ items: enriched, total: parseFloat(total.toFixed(2)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:sessionId/items', async (req, res) => {
  const redis = req.app.locals.redis;
  const pool = req.app.locals.pool;
  const { productId, quantity = 1 } = req.body;
  if (!productId) return res.status(400).json({ error: 'productId required' });
  try {
    const product = await pool.query('SELECT * FROM products WHERE id = $1', [productId]);
    if (product.rows.length === 0) return res.status(404).json({ error: 'Product not found' });
    if (product.rows[0].stock < quantity) return res.status(400).json({ error: 'Insufficient stock' });
    const cart = await getCart(redis, req.params.sessionId);
    const existing = cart.items.find(i => i.productId === productId);
    if (existing) {
      existing.quantity += quantity;
    } else {
      cart.items.push({ productId, quantity });
    }
    await saveCart(redis, req.params.sessionId, cart);
    res.json({ message: 'Item added', cart });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:sessionId/items/:productId', async (req, res) => {
  const redis = req.app.locals.redis;
  const { quantity } = req.body;
  const productId = parseInt(req.params.productId);
  try {
    const cart = await getCart(redis, req.params.sessionId);
    if (quantity <= 0) {
      cart.items = cart.items.filter(i => i.productId !== productId);
    } else {
      const item = cart.items.find(i => i.productId === productId);
      if (item) item.quantity = quantity;
    }
    await saveCart(redis, req.params.sessionId, cart);
    res.json({ message: 'Cart updated', cart });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:sessionId/items/:productId', async (req, res) => {
  const redis = req.app.locals.redis;
  const productId = parseInt(req.params.productId);
  try {
    const cart = await getCart(redis, req.params.sessionId);
    cart.items = cart.items.filter(i => i.productId !== productId);
    await saveCart(redis, req.params.sessionId, cart);
    res.json({ message: 'Item removed', cart });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:sessionId', async (req, res) => {
  const redis = req.app.locals.redis;
  try {
    await redis.del(`cart:${req.params.sessionId}`);
    res.json({ message: 'Cart cleared' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
