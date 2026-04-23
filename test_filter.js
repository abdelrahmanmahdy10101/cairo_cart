
    const products = [
        // --- HOMEPAGE FLASH DEALS ---
        { id: 101, name: "Apple Watch Series 9 GPS 41mm Midnight Aluminum Case", brand: "Apple", category: "electronics", price: 529.00, image: "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=400&q=80", rating: 4.8, reviews: 1200, discount: 25 },
        { id: 102, name: "Apple AirPods Pro (2nd Generation) with MagSafe Case", brand: "Apple", category: "electronics", price: 249.00, image: "https://images.unsplash.com/photo-1603351154351-5cf23309275b?w=400&q=80", rating: 5.0, reviews: 8500, discount: 20 },
        { id: 103, name: "Garmin Venu 2 Plus GPS Smartwatch Slate", brand: "Garmin", category: "electronics", price: 449.99, image: "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=400&q=80", rating: 4.5, reviews: 420, discount: 10 },
        { id: 104, name: "Sony DualSense Wireless Controller for PS5", brand: "Sony", category: "electronics", price: 74.99, image: "https://images.unsplash.com/photo-1606318801954-d46d46d3360a?w=400&q=80", rating: 4.7, reviews: 5600, discount: 8 },

        // Electronics
        { id: 1, name: "Wireless Noise-Cancelling Headphones", brand: "Sony", category: "electronics", price: 299.99, image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&q=80", rating: 4.8, reviews: 128, discount: 20 },
        { id: 2, name: "4K Action Camera Waterproof", brand: "GoPro", category: "electronics", price: 149.50, image: "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=500&q=80", rating: 4.5, reviews: 85, discount: 15 },
        { id: 4, name: "Professional DSLR Camera Body", brand: "Canon", category: "electronics", price: 1299.00, image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=500&q=80", rating: 4.9, reviews: 56, discount: 10 },
        { id: 15, name: "65-inch 4K Smart TV", brand: "Samsung", category: "electronics", price: 799.00, image: "https://images.unsplash.com/photo-1593784991095-a20506948430?w=500&q=80", rating: 4.6, reviews: 210, discount: 25 },
        { id: 47, name: "Bluetooth Party Speaker", brand: "JBL", category: "electronics", price: 189.99, image: "https://images.unsplash.com/photo-1589003077984-894e133dabab?w=500&q=80", rating: 4.6, reviews: 311, discount: 22 },
        { id: 48, name: "Portable Mini Projector", brand: "Anker", category: "electronics", price: 349.00, image: "https://images.unsplash.com/photo-1571415060716-baff5f717c37?w=500&q=80", rating: 4.4, reviews: 129, discount: 18 },

        // Computers
        { id: 9, name: "Ultra-Slim Laptop 13-inch", brand: "Dell", category: "computers", price: 999.00, image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=500&q=80", rating: 4.7, reviews: 210, discount: 12 },
        { id: 11, name: "Mechanical Gaming Keyboard", brand: "Razer", category: "computers", price: 89.99, image: "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=500&q=80", rating: 4.8, reviews: 455, discount: 30 },
        { id: 14, name: "External SSD 1TB", brand: "Samsung", category: "computers", price: 129.00, image: "https://images.unsplash.com/photo-1628151016008-5491f6874e0f?w=500&q=80", rating: 4.8, reviews: 156, discount: 40 },
        { id: 49, name: "27-inch 165Hz Gaming Monitor", brand: "MSI", category: "computers", price: 299.00, image: "https://images.unsplash.com/photo-1546538915-a9e2c8d9d77e?w=500&q=80", rating: 4.7, reviews: 273, discount: 20 },
        { id: 50, name: "Wireless Ergonomic Mouse", brand: "Logitech", category: "computers", price: 59.99, image: "https://images.unsplash.com/photo-1527814050087-3793815479db?w=500&q=80", rating: 4.5, reviews: 610, discount: 28 },


        // Fashion
        { id: 24, name: "Classic Leather Watch", brand: "Fossil", category: "fashion", price: 199.00, image: "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=500&q=80", rating: 4.7, reviews: 67, discount: 35 },
        { id: 30, name: "Summer Dress", brand: "Zara", category: "fashion", price: 49.90, image: "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=500&q=80", rating: 4.3, reviews: 85, discount: 20 },
        { id: 53, name: "Slim Fit Denim Jacket", brand: "Levi's", category: "fashion", price: 99.00, image: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=500&q=80", rating: 4.7, reviews: 178, discount: 35 },
        { id: 54, name: "Running Sneakers", brand: "Adidas", category: "fashion", price: 129.00, image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&q=80", rating: 4.8, reviews: 540, discount: 32 },
        
        // Home & Living
        { id: 36, name: "Velvet Accent Chair", brand: "Wayfair", category: "home-living", price: 189.00, image: "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=500&q=80", rating: 4.5, reviews: 65, discount: 15 },
        { id: 39, name: "Luxury Bed Sheets", brand: "Brooklinen", category: "home-living", price: 149.00, image: "https://images.unsplash.com/photo-1522771753035-7a5887592a84?w=500&q=80", rating: 4.8, reviews: 500, discount: 25 },
        { id: 55, name: "Minimal Table Lamp", brand: "IKEA", category: "home-living", price: 39.00, image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500&q=80", rating: 4.4, reviews: 291, discount: 18 },
        { id: 56, name: "Air Purifier Pro", brand: "Levoit", category: "home-living", price: 229.00, image: "https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=500&q=80", rating: 4.6, reviews: 364, discount: 27 },
        
        // Beauty
        { id: 42, name: "Luxury Face Cream", brand: "La Mer", category: "beauty", price: 350.00, image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=500&q=80", rating: 4.9, reviews: 200, discount: 10 },
        { id: 57, name: "Vitamin C Brightening Serum", brand: "The Ordinary", category: "beauty", price: 24.00, image: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=500&q=80", rating: 4.7, reviews: 982, discount: 22 },
        { id: 58, name: "Hydrating Sheet Mask Pack", brand: "Innisfree", category: "beauty", price: 19.00, image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=500&q=80", rating: 4.5, reviews: 430, discount: 15 },
        
        // Sports
        { id: 46, name: "Yoga Mat Non-Slip", brand: "Lululemon", category: "sports", price: 68.00, image: "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=500&q=80", rating: 4.9, reviews: 800, discount: 15 },
        { id: 59, name: "Adjustable Dumbbell Set", brand: "Bowflex", category: "sports", price: 399.00, image: "https://images.unsplash.com/photo-1517963879433-6ad2b056d712?w=500&q=80", rating: 4.8, reviews: 220, discount: 25 },
        { id: 60, name: "Fitness Tracker Band", brand: "Fitbit", category: "sports", price: 129.00, image: "https://images.unsplash.com/photo-1576243345690-4e4b79b63288?w=500&q=80", rating: 4.6, reviews: 701, discount: 20 },
    ];

function testRender(categoryFilter = 'all') {
    const allowedCategories = ['electronics', 'computers', 'home-living'];
    
    // Flash deals allows only specific categories (This is the INITIAL filter)
    let deals = products.filter(p => {
            const isDiscounted = p.discount > 0;
            const isAllowed = allowedCategories.includes(p.category);
            return isDiscounted && isAllowed;
    });

    if (categoryFilter !== 'all') {
        deals = deals.filter(p => p.category === categoryFilter);
    }

    console.log(`--- Filtering for: ${categoryFilter} ---`);
    console.log(`Found ${deals.length} items.`);
    deals.forEach(d => console.log(`- ${d.name} (${d.category})`));
}

testRender('all');
testRender('electronics');
testRender('computers');

testRender('home-living');
