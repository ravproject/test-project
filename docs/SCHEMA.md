# Database Schema (ERD & Table Design)

Dokumen ini menjelaskan struktur tabel PostgreSQL yang digunakan untuk manajemen produk, varian, harga/diskon, transaksi pembelian, ledger pergerakan stok, dan stock opname.

---

## 1. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    PRODUCTS ||--o{ PRODUCT_VARIANTS : has
    PRODUCTS ||--o{ PRODUCT_IMAGES : has
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : included_in
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCT_VARIANTS ||--o{ STOCK_MOVEMENTS : tracks
    STOCK_OPNAMES ||--|{ STOCK_OPNAME_ITEMS : contains
    PRODUCT_VARIANTS ||--o{ STOCK_OPNAME_ITEMS : audited_in

    USERS {
        uuid id PK
        string username UK
        string password_hash
        string role "ADMIN | STAFF"
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    PRODUCTS {
        uuid id PK
        string name
        string slug UK
        text description
        boolean is_active
        timestamp deleted_at
        timestamp created_at
        timestamp updated_at
    }

    PRODUCT_VARIANTS {
        uuid id PK
        uuid product_id FK
        string sku UK
        string barcode UK
        string name "e.g. Merah - L, atau Default"
        decimal price
        string discount_type "NONE | PERCENTAGE | FIXED"
        decimal discount_value
        int stock
        timestamp deleted_at
        timestamp created_at
        timestamp updated_at
    }

    PRODUCT_IMAGES {
        uuid id PK
        uuid product_id FK
        string url
        boolean is_primary
        int sort_order
    }

    ORDERS {
        uuid id PK
        string order_number UK
        decimal total_amount
        string payment_method "CASH | DEBIT | ONLINE | LAINNYA"
        string status "PENDING | COMPLETED | CANCELLED"
        timestamp created_at
    }

    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid variant_id FK
        int quantity
        decimal unit_price "Harga setelah diskon saat beli"
        decimal subtotal
    }

    STOCK_MOVEMENTS {
        uuid id PK
        uuid variant_id FK
        string type "IN | OUT | OPNAME_ADJUSTMENT"
        int quantity_change "Positif atau Negatif"
        int stock_after
        string reference_id "order_id atau opname_id"
        string notes
        string created_by
        timestamp created_at
    }

    STOCK_OPNAMES {
        uuid id PK
        string opname_number UK
        timestamp opname_date
        string status "DRAFT | COMPLETED"
        uuid created_by
        timestamp completed_at
        timestamp created_at
    }

    STOCK_OPNAME_ITEMS {
        uuid id PK
        uuid opname_id FK
        uuid variant_id FK
        int system_stock
        int physical_stock
        int difference
        string notes
    }
```

---

## 2. Catatan Desain & Constraints
- **Soft Delete**: `PRODUCTS.deleted_at` dan `PRODUCT_VARIANTS.deleted_at` digunakan agar histori transaksi (`ORDER_ITEMS`) dan audit (`STOCK_MOVEMENTS`) tetap utuh.
- **Tipe Data Harga**: Gunakan `DECIMAL(12, 2)` untuk `price`, `discount_value`, `unit_price`, `subtotal`, dan `total_amount` agar bebas dari *floating-point precision error*.
- **Check Constraint**: `PRODUCT_VARIANTS.stock >= 0` di level database sebagai lapisan pengaman terakhir agar stok tidak pernah bernilai negatif.
- **Indexing**: Buat index pada `products.name`, `product_variants.sku`, `orders.order_number`, `stock_movements.variant_id`, dan semua *Foreign Keys*.
