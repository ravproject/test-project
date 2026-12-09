<template>
  <div class="min-h-[80vh] flex items-center justify-center">
    <div class="w-full max-w-md bg-white rounded-xl shadow-sm border border-slate-200 p-8">
      <div class="text-center mb-6">
        <h1 class="text-2xl font-bold text-indigo-600 tracking-tight">
          MiniPOS<span class="text-slate-800">Inventory</span>
        </h1>
        <p class="text-sm text-slate-500 mt-1">Masuk ke akun Anda untuk melanjutkan</p>
      </div>

      <form @submit.prevent="handleLogin" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Username</label>
          <input
            v-model="username"
            type="text"
            required
            placeholder="admin atau staff"
            class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Password</label>
          <input
            v-model="password"
            type="password"
            required
            placeholder="••••••••"
            class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <p v-if="errorMessage" class="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {{ errorMessage }}
        </p>

        <button
          type="submit"
          :disabled="loading"
          class="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium rounded-lg text-sm transition"
        >
          {{ loading ? 'Memproses...' : 'Masuk' }}
        </button>

        <div class="pt-3 border-t border-slate-200">
          <p class="text-xs text-slate-500 text-center mb-2">Login cepat (Demo)</p>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              :disabled="loading"
              @click="quickLogin('admin', 'admin123')"
              class="py-2 px-3 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-medium rounded-lg text-xs transition"
            >
              Masuk sebagai Admin
            </button>
            <button
              type="button"
              :disabled="loading"
              @click="quickLogin('staff', 'staff123')"
              class="py-2 px-3 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-medium rounded-lg text-xs transition"
            >
              Masuk sebagai Staff
            </button>
          </div>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
const config = useRuntimeConfig();
const tokenCookie = useCookie<string | null>('auth_token');
const userCookie = useCookie<{ username: string; role: string } | null>('auth_user');

const username = ref('');
const password = ref('');
const loading = ref(false);
const errorMessage = ref('');

async function quickLogin(user: string, pass: string) {
  username.value = user;
  password.value = pass;
  await handleLogin();
}

async function handleLogin() {
  loading.value = true;
  errorMessage.value = '';
  try {
    const res = await $fetch<{ accessToken: string; user: { username: string; role: string } }>(
      `${config.public.apiBase}/api/auth/login`,
      {
        method: 'POST',
        body: { username: username.value, password: password.value },
      },
    );
    tokenCookie.value = res.accessToken;
    userCookie.value = res.user;
    await navigateTo('/');
  } catch (err: any) {
    errorMessage.value = err?.data?.message || 'Username atau password salah';
  } finally {
    loading.value = false;
  }
}
</script>
