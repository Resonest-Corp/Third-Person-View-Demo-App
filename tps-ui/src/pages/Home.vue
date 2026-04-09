<template>
  <div class="relative h-screen w-screen overflow-hidden bg-white">

    <nav class="absolute top-5 left-0 z-50 translate-x-[5%]">
      <div class="flex items-center rounded-full border border-black/10 bg-white/70 p-1 shadow-lg backdrop-blur-md">

        <router-link to="/main-camera"
          class="rounded-full px-4 py-1.5 text-sm font-medium text-gray-800 transition-all hover:bg-black/5"
          active-class="!bg-gray-800 !text-white">
          Main View
        </router-link>

        <div class="mx-1 h-5 w-[1px] bg-black/10"></div>

        <router-link to="/top-camera"
          class="rounded-full px-4 py-1.5 text-sm font-medium text-gray-800 transition-all hover:bg-black/5"
          active-class="!bg-gray-800 !text-white">
          Top View
        </router-link>

      </div>
    </nav>

    <main class="h-full w-full">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
  </div>
</template>

<style scoped>
/* Only keeping the transition logic since Tailwind doesn't handle Vue transitions natively */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.4s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>