export default defineNuxtRouteMiddleware((to) => {
  const token = useCookie<string | null>('auth_token');
  const user = useCookie<{ username: string; role: string } | null>('auth_user');

  if (!token.value && to.path !== '/login') {
    return navigateTo('/login');
  }

  if (token.value && to.path === '/login') {
    return navigateTo('/');
  }

  if (to.path === '/products' && user.value?.role !== 'ADMIN') {
    return navigateTo('/');
  }
});
