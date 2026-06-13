CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price NUMERIC(10, 2) NOT NULL,
    image_url VARCHAR(500),
    stock INTEGER DEFAULT 0,
    category VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    session_id VARCHAR(100) NOT NULL,
    customer_name VARCHAR(255),
    customer_email VARCHAR(255),
    customer_address TEXT,
    total NUMERIC(10, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id),
    product_id INTEGER REFERENCES products(id),
    quantity INTEGER NOT NULL,
    price NUMERIC(10, 2) NOT NULL
);

INSERT INTO products (name, description, price, image_url, stock, category) VALUES
('Laptop Pro 15"', 'Laptop de alto rendimiento con procesador Intel i7, 16GB RAM, 512GB SSD', 1299.99, 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=400&h=300', 10, 'Electronics'),
('Mouse Inalámbrico', 'Mouse ergonómico inalámbrico con DPI ajustable hasta 3200', 29.99, 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=400&h=300', 50, 'Electronics'),
('Teclado Mecánico RGB', 'Teclado mecánico con switches Cherry MX y retroiluminación RGB', 89.99, 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=400&h=300', 30, 'Electronics'),
('Monitor 4K 27"', 'Monitor UHD con panel IPS, 144Hz y HDR600', 449.99, 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=400&h=300', 15, 'Electronics'),
('Auriculares Noise-Cancel', 'Auriculares inalámbricos con cancelación activa de ruido, 30h batería', 199.99, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&h=300', 25, 'Electronics'),
('Webcam HD 1080p', 'Webcam Full HD con micrófono integrado y autofocus', 79.99, 'https://images.unsplash.com/photo-1591696331111-ef9586a5b17a?auto=format&fit=crop&w=400&h=300', 40, 'Electronics'),
('SSD Externo 1TB', 'Disco sólido portátil USB-C 3.2, velocidad 1050MB/s', 109.99, 'https://images.unsplash.com/photo-1597138804456-e7dca7f59d54?auto=format&fit=crop&w=400&h=300', 20, 'Storage'),
('Hub USB-C 7 en 1', 'Hub multipuerto con HDMI 4K, USB 3.0, SD card reader y carga 100W', 49.99, 'https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=400&h=300', 35, 'Accessories'),
('Silla Ergonómica', 'Silla de oficina con soporte lumbar ajustable y reposabrazos 4D', 399.99, 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=400&h=300', 8, 'Furniture'),
('Escritorio Standing', 'Escritorio de pie eléctrico con memoria de posiciones, 120x60cm', 599.99, 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=400&h=300', 5, 'Furniture'),
('Cámara Mirrorless', 'Cámara 24MP con lente 18-55mm, video 4K y estabilización óptica', 899.99, 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&h=300', 12, 'Photography'),
('Impresora Láser Color', 'Impresora láser a color con WiFi, dúplex automático, 25ppm', 349.99, 'https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?auto=format&fit=crop&w=400&h=300', 18, 'Office');
