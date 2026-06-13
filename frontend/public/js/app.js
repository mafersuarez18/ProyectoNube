const API_BASE = '/api';

function getSessionId() {
  let sid = localStorage.getItem('sessionId');
  if (!sid) {
    sid = 'sess_' + Math.random().toString(36).substr(2, 12) + Date.now().toString(36);
    localStorage.setItem('sessionId', sid);
  }
  return sid;
}

async function apiFetch(path, options = {}) {
  const res = await fetch(API_BASE + path, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function showToast(msg, type = '') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  container.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

async function updateCartBadge() {
  try {
    const cart = await apiFetch(`/cart/${getSessionId()}`);
    const count = cart.items.reduce((sum, i) => sum + i.quantity, 0);
    const badge = document.getElementById('cartBadge');
    if (badge) badge.textContent = count || '';
  } catch {}
}

// ─── INDEX PAGE ──────────────────────────────────────────────────────────────
async function loadProducts() {
  const grid = document.getElementById('productsGrid');
  if (!grid) return;

  grid.innerHTML = '<div class="loading"><div class="spinner"></div><br>Cargando productos...</div>';

  try {
    const categories = await apiFetch('/products/categories');
    const select = document.getElementById('categoryFilter');
    if (select) {
      categories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        select.appendChild(opt);
      });
    }
    await renderProducts();
  } catch (err) {
    grid.innerHTML = `<p style="color:red">Error cargando productos: ${err.message}</p>`;
  }
}

async function renderProducts() {
  const grid = document.getElementById('productsGrid');
  const search = document.getElementById('searchInput')?.value || '';
  const category = document.getElementById('categoryFilter')?.value || '';

  let url = '/products?';
  if (search) url += `search=${encodeURIComponent(search)}&`;
  if (category) url += `category=${encodeURIComponent(category)}`;

  try {
    const products = await apiFetch(url);
    if (products.length === 0) {
      grid.innerHTML = '<p style="color:var(--muted);padding:2rem">No se encontraron productos.</p>';
      return;
    }

    const quantities = {};
    grid.innerHTML = products.map(p => `
      <div class="product-card">
        <img src="${p.image_url}" alt="${p.name}" loading="lazy">
        <div class="card-body">
          <span class="category-tag">${p.category}</span>
          <h3>${p.name}</h3>
          <p>${p.description.substring(0, 80)}...</p>
          <div class="price">$${parseFloat(p.price).toFixed(2)}</div>
          <div class="stock">${p.stock} disponibles</div>
          <div class="card-actions">
            <div class="qty-control">
              <button onclick="changeQty(${p.id}, -1)">−</button>
              <span id="qty-${p.id}">1</span>
              <button onclick="changeQty(${p.id}, 1)">+</button>
            </div>
            <button class="btn btn-primary btn-sm" onclick="addToCart(${p.id})">
              + Carrito
            </button>
          </div>
        </div>
      </div>
    `).join('');
  } catch (err) {
    grid.innerHTML = `<p style="color:red">Error: ${err.message}</p>`;
  }
}

function changeQty(productId, delta) {
  const span = document.getElementById(`qty-${productId}`);
  if (!span) return;
  let val = parseInt(span.textContent) + delta;
  if (val < 1) val = 1;
  if (val > 10) val = 10;
  span.textContent = val;
}

async function addToCart(productId) {
  const qty = parseInt(document.getElementById(`qty-${productId}`)?.textContent || 1);
  try {
    await apiFetch(`/cart/${getSessionId()}/items`, {
      method: 'POST',
      body: JSON.stringify({ productId, quantity: qty }),
    });
    showToast('Producto agregado al carrito', 'success');
    updateCartBadge();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ─── CART PAGE ───────────────────────────────────────────────────────────────
async function loadCart() {
  const container = document.getElementById('cartContainer');
  if (!container) return;

  container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

  try {
    const cart = await apiFetch(`/cart/${getSessionId()}`);
    if (cart.items.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2 9m12-9l2 9m-9-4h4"/>
          </svg>
          <h2>Tu carrito está vacío</h2>
          <p>Agrega productos para continuar comprando</p>
          <br><a href="/" class="btn btn-primary">Ver Productos</a>
        </div>`;
      return;
    }

    const itemsHtml = cart.items.map(item => `
      <div class="cart-item" id="item-${item.productId}">
        <img src="${item.product?.image_url}" alt="${item.product?.name}">
        <div class="item-info">
          <h3>${item.product?.name}</h3>
          <p>${item.product?.category}</p>
          <div class="qty-control" style="margin-top:.5rem">
            <button onclick="updateCartItem(${item.productId}, ${item.quantity - 1})">−</button>
            <span>${item.quantity}</span>
            <button onclick="updateCartItem(${item.productId}, ${item.quantity + 1})">+</button>
          </div>
        </div>
        <div style="text-align:right">
          <div class="item-price">$${(parseFloat(item.product?.price) * item.quantity).toFixed(2)}</div>
          <div style="font-size:.8rem;color:var(--muted);margin-bottom:.5rem">
            $${parseFloat(item.product?.price).toFixed(2)} c/u
          </div>
          <button class="btn btn-danger btn-sm" onclick="removeFromCart(${item.productId})">
            Eliminar
          </button>
        </div>
      </div>`).join('');

    container.innerHTML = `
      ${itemsHtml}
      <div class="cart-summary">
        <div class="total-line">
          <span>Total</span>
          <span>$${cart.total.toFixed(2)}</span>
        </div>
        <a href="/checkout.html" class="btn btn-accent" style="width:100%;text-align:center;display:block">
          Proceder al Pago →
        </a>
      </div>`;
  } catch (err) {
    container.innerHTML = `<p style="color:red">Error: ${err.message}</p>`;
  }
}

async function updateCartItem(productId, quantity) {
  try {
    await apiFetch(`/cart/${getSessionId()}/items/${productId}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    });
    loadCart();
    updateCartBadge();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function removeFromCart(productId) {
  try {
    await apiFetch(`/cart/${getSessionId()}/items/${productId}`, { method: 'DELETE' });
    showToast('Producto eliminado', 'success');
    loadCart();
    updateCartBadge();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ─── CHECKOUT PAGE ───────────────────────────────────────────────────────────
async function loadCheckoutSummary() {
  const summary = document.getElementById('orderSummary');
  if (!summary) return;
  try {
    const cart = await apiFetch(`/cart/${getSessionId()}`);
    if (cart.items.length === 0) {
      window.location.href = '/cart.html';
      return;
    }
    summary.innerHTML = cart.items.map(item => `
      <div class="order-summary-item">
        <span>${item.product?.name} × ${item.quantity}</span>
        <span>$${(parseFloat(item.product?.price) * item.quantity).toFixed(2)}</span>
      </div>`).join('') +
      `<div class="order-summary-total"><span>Total</span><span>$${cart.total.toFixed(2)}</span></div>`;
  } catch {}
}

async function submitOrder(e) {
  e.preventDefault();
  const btn = document.getElementById('submitBtn');
  btn.disabled = true;
  btn.textContent = 'Procesando...';

  const data = {
    sessionId: getSessionId(),
    customerName: document.getElementById('name').value,
    customerEmail: document.getElementById('email').value,
    customerAddress: document.getElementById('address').value,
  };

  try {
    const result = await apiFetch('/orders', { method: 'POST', body: JSON.stringify(data) });
    window.location.href = `/confirmation.html?orderId=${result.order.id}`;
  } catch (err) {
    showToast(err.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Confirmar Pedido';
  }
}

// ─── CONFIRMATION PAGE ───────────────────────────────────────────────────────
async function loadConfirmation() {
  const container = document.getElementById('confirmationContainer');
  if (!container) return;
  const orderId = new URLSearchParams(window.location.search).get('orderId');
  if (!orderId) { window.location.href = '/'; return; }
  try {
    const { order, items } = await apiFetch(`/orders/${orderId}`);
    container.innerHTML = `
      <div class="confirmation">
        <div class="checkmark">✓</div>
        <h1>¡Pedido Confirmado!</h1>
        <p>Gracias ${order.customer_name}, tu pedido #${order.id} ha sido procesado correctamente.</p>
        <div class="order-details-card">
          <h3 style="margin-bottom:1rem">Detalles del Pedido</h3>
          ${items.map(i => `
            <div class="order-summary-item">
              <span>${i.name} × ${i.quantity}</span>
              <span>$${(parseFloat(i.price) * i.quantity).toFixed(2)}</span>
            </div>`).join('')}
          <div class="order-summary-total">
            <span>Total Pagado</span>
            <span>$${parseFloat(order.total).toFixed(2)}</span>
          </div>
          <div style="margin-top:1rem;font-size:.9rem;color:var(--muted)">
            <p>📧 Confirmación enviada a: ${order.customer_email}</p>
            <p>📦 Dirección: ${order.customer_address}</p>
          </div>
        </div>
        <a href="/" class="btn btn-primary">Seguir Comprando</a>
      </div>`;
  } catch (err) {
    container.innerHTML = `<p style="color:red">Error cargando pedido: ${err.message}</p>`;
  }
}

// ─── INIT ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  updateCartBadge();
  loadProducts();
  loadCart();
  loadCheckoutSummary();
  loadConfirmation();

  document.getElementById('searchInput')?.addEventListener('input', () => renderProducts());
  document.getElementById('categoryFilter')?.addEventListener('change', () => renderProducts());
  document.getElementById('checkoutForm')?.addEventListener('submit', submitOrder);
});

// Refresca datos cuando el navegador restaura la página desde bfcache
window.addEventListener('pageshow', (e) => {
  if (e.persisted) {
    updateCartBadge();
    renderProducts();
    loadCart();
  }
});
