<template>
  <div :class="route.path === '/login' ? 'h-screen overflow-hidden bg-slate-50 text-slate-800' : 'min-h-screen bg-slate-50 text-slate-800'">
    <nav v-if="route.path !== '/login'" class="bg-white/90 backdrop-blur border-b border-slate-200 sticky top-0 z-20 shadow-sm">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between h-16 items-center">
          <div class="flex items-center gap-6">
            <NuxtLink to="/" class="flex items-center gap-2 text-xl font-bold text-indigo-600 tracking-tight">
              <ShoppingBag class="w-6 h-6" />
              <span>MiniPOS</span>
            </NuxtLink>
            <div class="flex gap-1.5">
              <NuxtLink
                to="/"
                class="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
                active-class="bg-indigo-50 text-indigo-700 hover:bg-indigo-50"
              >
                <ShoppingBag class="w-4 h-4" />
                <span>Katalog & Kasir</span>
              </NuxtLink>
              <NuxtLink
                v-if="userCookie?.role === 'ADMIN'"
                to="/products"
                class="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
                active-class="bg-indigo-50 text-indigo-700 hover:bg-indigo-50"
              >
                <Package class="w-4 h-4" />
                <span>Kelola Produk</span>
              </NuxtLink>
              <NuxtLink
                to="/opname"
                class="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
                active-class="bg-indigo-50 text-indigo-700 hover:bg-indigo-50"
              >
                <ClipboardCheck class="w-4 h-4" />
                <span>Stock Opname</span>
              </NuxtLink>
              <NuxtLink
                to="/orders"
                class="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
                active-class="bg-indigo-50 text-indigo-700 hover:bg-indigo-50"
              >
                <Receipt class="w-4 h-4" />
                <span>Riwayat Transaksi</span>
              </NuxtLink>
              <NuxtLink
                to="/logs"
                class="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
                active-class="bg-indigo-50 text-indigo-700 hover:bg-indigo-50"
              >
                <History class="w-4 h-4" />
                <span>Log Stok</span>
              </NuxtLink>
            </div>
          </div>

          <div v-if="userCookie" class="flex items-center gap-3">
            <span
              :class="[
                'text-xs font-semibold px-2.5 py-1 rounded-full',
                userCookie.role === 'ADMIN'
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'bg-emerald-100 text-emerald-700',
              ]"
            >
              {{ userCookie.username }} · {{ userCookie.role }}
            </span>
            <button
              @click="handleLogout"
              class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50 transition"
            >
              <LogOut class="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </div>
    </nav>

    <main :class="route.path === '/login' ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6'">
      <NuxtPage />
    </main>
    <AppDialogModal />
  </div>
</template>

<script setup lang="ts">
import { ShoppingBag, Package, ClipboardCheck, Receipt, History, LogOut } from 'lucide-vue-next';

const route = useRoute();
const tokenCookie = useCookie<string | null>('auth_token');
const userCookie = useCookie<{ username: string; role: string } | null>('auth_user');

async function handleLogout() {
  tokenCookie.value = null;
  userCookie.value = null;
  await navigateTo('/login');
}
</script>
