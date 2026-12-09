<template>
  <div class="min-h-screen lg:fixed lg:inset-0 lg:overflow-hidden flex flex-col lg:flex-row bg-slate-50">
    <!-- Left Panel: Branding & Value Proposition (Desktop) -->
    <div class="hidden lg:flex lg:w-1/2 bg-indigo-950 text-white p-8 xl:p-12 flex-col justify-between relative overflow-hidden">
      <!-- Subtle abstract background accent -->
      <div class="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-indigo-800/30 blur-3xl pointer-events-none" />
      <div class="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-indigo-600/20 blur-3xl pointer-events-none" />

      <div class="relative z-10 flex items-center gap-2.5">
        <div class="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm">
          <ShoppingBag class="w-5 h-5 text-white" />
        </div>
        <span class="text-xl font-bold tracking-tight">MiniPOS</span>
      </div>

      <div class="relative z-10 max-w-md space-y-6">
        <div class="space-y-3">
          <h2 class="text-3xl xl:text-4xl font-bold tracking-tight leading-tight">
            Kelola Bisnis Lebih Mudah.
          </h2>
          <p class="text-sm text-indigo-200 leading-relaxed">
            Platform kasir dan manajemen inventaris modern untuk membantu toko retail memantau stok, mempercepat transaksi, dan mencatat riwayat penjualan secara akurat.
          </p>
        </div>

        <div class="space-y-3 pt-2">
          <div class="flex items-start gap-3 p-3.5 rounded-xl bg-white/5 border border-white/10">
            <div class="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0">
              <Package class="w-4 h-4" />
            </div>
            <div>
              <p class="text-sm font-semibold text-white">Manajemen Produk</p>
              <p class="text-xs text-indigo-200/80">Kelola varian, harga, diskon, dan barcode dalam satu tempat.</p>
            </div>
          </div>

          <div class="flex items-start gap-3 p-3.5 rounded-xl bg-white/5 border border-white/10">
            <div class="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0">
              <ClipboardCheck class="w-4 h-4" />
            </div>
            <div>
              <p class="text-sm font-semibold text-white">Monitoring Inventaris</p>
              <p class="text-xs text-indigo-200/80">Pantau pergerakan stok dan lakukan stock opname secara terstruktur.</p>
            </div>
          </div>

          <div class="flex items-start gap-3 p-3.5 rounded-xl bg-white/5 border border-white/10">
            <div class="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0">
              <Zap class="w-4 h-4" />
            </div>
            <div>
              <p class="text-sm font-semibold text-white">Transaksi Lebih Praktis</p>
              <p class="text-xs text-indigo-200/80">Proses checkout cepat dengan dukungan scanner dan cetak struk 58mm.</p>
            </div>
          </div>
        </div>
      </div>

      <div class="relative z-10 text-xs text-indigo-300/70">
        &copy; {{ new Date().getFullYear() }} MiniPOS. Retail Point of Sale &amp; Inventory.
      </div>
    </div>

    <!-- Right Panel: Login Form -->
    <div class="flex-1 flex items-center justify-center p-6 sm:p-10">
      <div class="w-full max-w-md space-y-6">
        <!-- Mobile Compact Branding -->
        <div class="lg:hidden flex items-center justify-center gap-2">
          <div class="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm">
            <ShoppingBag class="w-5 h-5 text-white" />
          </div>
          <span class="text-xl font-bold text-slate-900 tracking-tight">MiniPOS</span>
        </div>

        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-7 sm:p-8 space-y-6">
          <div class="space-y-1">
            <h1 class="text-2xl font-bold text-slate-900 tracking-tight">Selamat Datang Kembali</h1>
            <p class="text-sm text-slate-500">Masuk ke akun Anda untuk melanjutkan.</p>
          </div>

          <form novalidate @submit.prevent="handleLogin" class="space-y-4">
            <div>
              <label for="username" class="block text-xs font-semibold text-slate-700 mb-1.5">Username</label>
              <div class="relative">
                <User class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="username"
                  v-model="username"
                  type="text"
                  autofocus
                  autocomplete="username"
                  placeholder="Masukkan username"
                  class="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm bg-white"
                />
              </div>
            </div>

            <div>
              <label for="password" class="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
              <div class="relative">
                <Lock class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="current-password"
                  placeholder="Masukkan password"
                  class="w-full pl-9 pr-10 py-2.5 border border-slate-300 rounded-xl text-sm bg-white"
                />
                <button
                  type="button"
                  @click="showPassword = !showPassword"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  :title="showPassword ? 'Sembunyikan password' : 'Tampilkan password'"
                >
                  <EyeOff v-if="showPassword" class="w-4 h-4" />
                  <Eye v-else class="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              v-if="errorMsg"
              class="flex items-start gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 p-3 rounded-xl"
            >
              <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
              <span>{{ errorMsg }}</span>
            </div>

            <button
              type="submit"
              :disabled="loading || !username.trim() || !password"
              class="w-full py-2.5 px-4 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 active:bg-indigo-800 disabled:bg-slate-300 disabled:cursor-not-allowed transition flex items-center justify-center gap-2 shadow-sm"
            >
              <Loader2 v-if="loading" class="w-4 h-4 animate-spin" />
              <span>{{ loading ? 'Memproses...' : 'Masuk ke Dashboard' }}</span>
            </button>
          </form>

          <div class="pt-4 border-t border-slate-100 space-y-2.5">
            <p class="text-[11px] text-center text-slate-400 font-medium">Login cepat (Demo)</p>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                @click="quickLogin('admin', 'admin123')"
                :disabled="loading"
                class="py-2 px-3 rounded-xl text-xs font-semibold border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition disabled:opacity-50"
              >
                Masuk sebagai Admin
              </button>
              <button
                type="button"
                @click="quickLogin('staff', 'staff123')"
                :disabled="loading"
                class="py-2 px-3 rounded-xl text-xs font-semibold border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition disabled:opacity-50"
              >
                Masuk sebagai Staff
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  ShoppingBag,
  Package,
  ClipboardCheck,
  Zap,
  User,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from 'lucide-vue-next';

const config = useRuntimeConfig();
const tokenCookie = useCookie<string | null>('auth_token');
const userCookie = useCookie<{ username: string; role: string } | null>('auth_user');

const username = ref('');
const password = ref('');
const showPassword = ref(false);
const loading = ref(false);
const errorMsg = ref('');

const handleLogin = async () => {
  if (loading.value) return;
  if (!username.value.trim() || !password.value) {
    errorMsg.value = 'Username dan password wajib diisi.';
    return;
  }
  loading.value = true;
  errorMsg.value = '';
  try {
    const res: any = await $fetch(`${config.public.apiBase}/api/auth/login`, {
      method: 'POST',
      body: { username: username.value.trim(), password: password.value },
    });
    tokenCookie.value = res.accessToken;
    userCookie.value = res.user;
    await navigateTo('/');
  } catch (err: any) {
    errorMsg.value = err?.data?.message || 'Username atau password salah. Silakan coba lagi.';
  } finally {
    loading.value = false;
  }
};

const quickLogin = async (u: string, p: string) => {
  username.value = u;
  password.value = p;
  await handleLogin();
};
</script>
