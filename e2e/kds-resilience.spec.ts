import { test, expect } from '@playwright/test';

test.describe('DapurSync KDS Real-Time & Offline Resilience', () => {
  test('Scenario 1: Offline -> Update Order Status -> Pending Badge -> Online -> Auto-Sync', async ({
    page,
    context,
  }) => {
    await page.goto('/live-board');

    // 1. Pastikan tiket awal dimuat
    await expect(page.getByText('Live Kitchen Board')).toBeVisible();

    // 2. Matikan koneksi jaringan browser (Offline)
    await context.setOffline(true);

    // 3. Klik tombol aksi pertama yang tersedia di papan (Start Cooking / Food Ready / Antar)
    const firstActionBtn = page
      .locator('button')
      .filter({ hasText: /Start Cooking|Mark as Ready|Dispatch \/ Complete/i })
      .first();

    await expect(firstActionBtn).toBeVisible();
    await firstActionBtn.click();

    // 4. Verifikasi indikator Offline Mode & Pending Sync muncul
    await expect(page.getByText(/Offline Mode/i)).toBeVisible();
    await expect(page.getByText(/Pending Sync:\s*1/i)).toBeVisible();

    // 5. Pulihkan koneksi jaringan (Online)
    await context.setOffline(false);

    // 6. Verifikasi antrean terkirim otomatis dan badge Pending Sync hilang
    await expect(page.getByText(/Pending Sync/i)).toHaveCount(0, { timeout: 10_000 });
  });

  test('Scenario 2: Simulate WS Disconnect (Code 4001) -> Reconnect Banner -> Auto-Recover', async ({
    page,
    request,
  }) => {
    await page.goto('/live-board');
    await expect(page.getByText('Live Kitchen Board')).toBeVisible();

    // Tembak endpoint simulasi disconnect pada server Node WS Relay
    const res = await request.post('http://localhost:8080/simulate/disconnect');
    expect(res.ok()).toBeTruthy();

    // Verifikasi banner peringatan reconnect muncul
    const reconnectBanner = page.getByText(/Code 4001|Attempting to reconnect/i);
    await expect(reconnectBanner).toBeVisible({ timeout: 5_000 });

    // Tunggu auto-reconnect berhasil dan banner otomatis menghilang
    await expect(reconnectBanner).toHaveCount(0, { timeout: 10_000 });
  });
});
