import { test, expect, type Page } from '@playwright/test';

async function loginAs(page: Page, role: 'admin' | 'staff') {
  await page.goto('/login');
  await page.waitForLoadState('networkidle');
  if (role === 'admin') {
    await page.getByRole('button', { name: 'Masuk sebagai Admin' }).click();
  } else {
    await page.getByRole('button', { name: 'Masuk sebagai Staff' }).click();
  }
  await page.waitForURL('**/');
}

test.describe('MiniPOS E2E Suite (Positive & Negative)', () => {
  test('1. Auth & Role: negative validation, wrong credentials, staff RBAC, admin login', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    // Negative: empty fields -> submit button disabled
    await expect(page.getByRole('button', { name: 'Masuk ke Dashboard' })).toBeDisabled();

    // Negative: wrong password
    await page.locator('#username').fill('admin');
    await page.locator('#password').fill('salah123');
    await page.getByRole('button', { name: 'Masuk ke Dashboard' }).click();
    await expect(page.getByText(/salah/i)).toBeVisible();

    // Positive: Staff login & RBAC (/products hidden and redirected)
    await loginAs(page, 'staff');
    await expect(page.getByRole('link', { name: 'Kelola Produk' })).toHaveCount(0);
    await page.goto('/products');
    await page.waitForURL('**/');

    // Logout, toggle show/hide password & manual login with Enter
    await page.getByRole('button', { name: /Keluar/i }).click();
    await page.waitForURL('**/login');
    await page.waitForLoadState('networkidle');
    await page.locator('#username').fill('admin');
    await page.locator('#password').fill('admin123');
    await page.locator('button[title*="password"]').click();
    await expect(page.locator('#password')).toHaveAttribute('type', 'text');
    await page.locator('button[title*="password"]').click();
    await expect(page.locator('#password')).toHaveAttribute('type', 'password');
    await page.locator('#password').press('Enter');
    await page.waitForURL('**/');
    await expect(page.getByRole('link', { name: 'Kelola Produk' })).toBeVisible();
  });

  test('2. Katalog & Kasir: Grid/List persist, barcode scan, cart, checkout & receipt', async ({ page }) => {
    await loginAs(page, 'admin');

    // Switch to List view & verify persists after reload
    await page.getByTitle('Tampilan Daftar').click();
    await expect(page.locator('table')).toBeVisible();
    await page.reload();
    await expect(page.locator('table')).toBeVisible();

    // Switch back to Grid view & test catalog filters
    await page.getByTitle('Tampilan Kartu').click();
    await page.getByRole('button', { name: 'Tersedia' }).click();
    await page.getByRole('button', { name: 'Stok Menipis (≤5)' }).click();
    await page.getByRole('button', { name: 'Habis' }).click();
    await page.getByRole('button', { name: 'Semua' }).click();

    // Negative: unknown barcode
    const barcodeInput = page.getByPlaceholder('Scan barcode / SKU + Enter');
    await barcodeInput.fill('BARCODE-TIDAK-ADA');
    await barcodeInput.press('Enter');
    await expect(page.getByText(/tidak ditemukan/i)).toBeVisible();

    // Positive: search product, add to cart, test +/-/remove, then add again
    const searchInput = page.getByPlaceholder('Cari nama produk atau SKU...');
    await searchInput.fill('Topi');
    await searchInput.fill('');

    const addBtn = page.getByRole('button', { name: '+ Tambah ke Keranjang' }).first();
    await addBtn.click();
    await expect(page.getByText('Checkout Sekarang')).toBeVisible();
    await page.getByTitle('Hapus item').first().click();
    await expect(page.getByText('Keranjang masih kosong')).toBeVisible();
    await addBtn.click();
    await expect(page.getByText('Checkout Sekarang')).toBeVisible();

    // Open CheckoutModal & test insufficient cash (negative)
    await page.getByRole('button', { name: 'Checkout Sekarang' }).click();
    await expect(page.getByText('Konfirmasi Pembayaran')).toBeVisible();
    const cashInput = page.locator('input[inputmode="numeric"]').first();
    await cashInput.fill('1');
    await expect(page.getByText(/Kurang Rp/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bayar & Selesaikan' })).toBeDisabled();

    // Positive: click Uang Pas & complete order -> ReceiptModal
    await page.getByRole('button', { name: 'Uang Pas' }).click();
    await page.getByRole('button', { name: 'Bayar & Selesaikan' }).click();
    await expect(page.locator('#pos-receipt')).toBeVisible();
    await expect(page.getByText('STATUS')).toBeVisible();
    await expect(page.getByText('LUNAS')).toBeVisible();
    await page.getByRole('button', { name: 'Tutup' }).click();
  });

  test('3. Kelola Produk: filter, pagination, create, edit, and delete via AppDialogModal', async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('/products');
    await expect(page.getByRole('heading', { name: 'Kelola Produk' })).toBeVisible();

    // Negative: empty Nama Produk & SKU -> inline error below inputs
    await page.getByRole('button', { name: /Tambah Produk/i }).click();
    const uniqueSku = `E2E-${Date.now().toString().slice(-5)}`;
    const modal = page.locator('div.fixed.inset-0').last();
    await modal.locator('input[type="text"]').first().fill('');
    await modal.locator('input[type="text"]').nth(1).fill('');
    await modal.getByRole('button', { name: 'Simpan Produk' }).click();
    await expect(modal.getByText('Nama Produk wajib diisi.')).toBeVisible();
    await expect(modal.getByText('SKU wajib diisi.')).toBeVisible();

    // Positive: fill & upload image & add/remove variant
    await modal.locator('input[type="text"]').first().fill(`Produk E2E ${uniqueSku}`);
    await modal.locator('input[type="text"]').nth(1).fill(`SKU-${uniqueSku}`);
    await modal.locator('input[type="file"]').setInputFiles({
      name: 'test-e2e.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'base64',
      ),
    });
    await expect(modal.getByText('Gambar siap digunakan')).toBeVisible();
    await modal.getByPlaceholder('Scan / ketik kode').first().fill(`BC-${uniqueSku}`);
    await modal.getByRole('button', { name: '+ Tambah Varian' }).click();
    await modal.getByRole('button', { name: 'Hapus Varian' }).last().click();
    await modal.getByRole('button', { name: 'Simpan Produk' }).click();
    await expect(page.getByText(`Produk E2E ${uniqueSku}`)).toBeVisible();

    // Filter search & BaseSelect (stock status + limit)
    await page.getByPlaceholder('Cari nama produk, SKU, atau barcode...').fill(uniqueSku);
    await expect(page.getByText(`Produk E2E ${uniqueSku}`)).toBeVisible();
    await page.getByRole('button', { name: /Semua Status Stok/i }).click();
    await page.getByRole('button', { name: 'Hanya Stok Tersedia' }).click();
    await page.getByRole('button', { name: /Hanya Stok Tersedia/i }).click();
    await page.getByRole('button', { name: 'Semua Status Stok' }).click();
    await page.getByRole('button', { name: /10 \/ hal/i }).click();
    await page.getByRole('button', { name: '20 / hal' }).click();

    // Edit product
    await page.getByTitle('Edit Produk').first().click();
    await modal.locator('input[type="text"]').first().fill(`Produk E2E ${uniqueSku} Edited`);
    await modal.getByRole('button', { name: 'Simpan Produk' }).click();
    await expect(page.getByText(`Produk E2E ${uniqueSku} Edited`)).toBeVisible();

    // Delete via AppDialogModal
    await page.getByTitle('Hapus Produk').first().click();
    await expect(page.getByText('Yakin ingin menghapus produk ini?')).toBeVisible();
    await page.getByRole('button', { name: 'Ya, Lanjutkan' }).click();
    await expect(page.getByText(`Produk E2E ${uniqueSku} Edited`)).toHaveCount(0);
  });

  test('4. Stock Opname: create with date, update physical stock, save draft, and delete draft', async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('/opname');
    await expect(page.getByRole('heading', { name: 'Stock Opname' })).toBeVisible();

    await page.getByRole('button', { name: '+ Buat Sesi Opname Baru' }).click();
    await expect(page.getByText('DRAFT').first()).toBeVisible();

    // Update physicalStock
    const physInput = page.locator('table input[type="number"]').first();
    if ((await physInput.count()) > 0) {
      await physInput.fill('5');
    }

    // Save draft -> AppDialogModal alert
    await page.getByRole('button', { name: 'Simpan Draft' }).first().click();
    await expect(page.getByText('Draft Stock Opname tersimpan!')).toBeVisible();
    await page.getByRole('button', { name: 'OK', exact: true }).click();

    // Delete draft -> AppDialogModal confirm
    await page.getByRole('button', { name: 'Hapus' }).first().click();
    await expect(page.getByText('Yakin ingin menghapus sesi opname DRAFT ini?')).toBeVisible();
    await page.getByRole('button', { name: 'Ya, Lanjutkan' }).click();

    // Create another session & Finalize
    await page.getByRole('button', { name: '+ Buat Sesi Opname Baru' }).click();
    await expect(page.getByText('DRAFT').first()).toBeVisible();
    await page.getByRole('button', { name: /Finalize/i }).first().click();
    await expect(page.getByText(/Yakin finalize/i)).toBeVisible();
    await page.getByRole('button', { name: 'Ya, Lanjutkan' }).click();
    await expect(page.getByText('Stock Opname selesai! Stok sistem telah diperbarui.')).toBeVisible();
    await page.getByRole('button', { name: 'OK', exact: true }).click();
    await expect(page.getByText('COMPLETED').first()).toBeVisible();
  });

  test('5. Riwayat Transaksi & Log Stok: filters, receipt modal, and logs table', async ({ page }) => {
    await loginAs(page, 'admin');

    // Orders page & filters
    await page.goto('/orders');
    await expect(page.getByRole('heading', { name: 'Riwayat Transaksi' })).toBeVisible();
    await page.getByRole('button', { name: /Semua Pembayaran/i }).click();
    await page.getByRole('button', { name: 'CASH' }).click();
    await page.getByRole('button', { name: /CASH/i }).click();
    await page.getByRole('button', { name: 'Semua Pembayaran' }).click();
    const printBtn = page.getByTitle('Cetak Struk').first();
    if ((await printBtn.count()) > 0) {
      await printBtn.click();
      await expect(page.locator('#pos-receipt')).toBeVisible();
      await page.getByRole('button', { name: 'Tutup' }).click();

      // Edit & Delete first order
      await page.getByTitle('Edit Transaksi').first().click();
      await expect(page.getByText(/Edit Transaksi/i)).toBeVisible();
      await page.getByRole('button', { name: 'Simpan Perubahan' }).click();
      await page.getByTitle('Hapus Transaksi').first().click();
      await expect(page.getByText(/Yakin ingin menghapus transaksi ini/i)).toBeVisible();
      await page.getByRole('button', { name: 'Ya, Lanjutkan' }).click();
    }

    // Logs page & filters
    await page.goto('/logs');
    await expect(page.getByRole('heading', { name: 'Log Perubahan Stok' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Oleh' })).toBeVisible();
    await page.getByPlaceholder('Cari produk, SKU, atau catatan...').fill('Penjualan');
    await page.getByPlaceholder('Cari produk, SKU, atau catatan...').fill('');
    await page.getByRole('button', { name: /Semua Tipe/i }).click();
    await page.getByRole('button', { name: 'OUT (Penjualan)' }).click();
    await page.getByRole('button', { name: /OUT \(Penjualan\)/i }).click();
    await page.getByRole('button', { name: 'Semua Tipe' }).click();
  });
});
