<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useUserStore } from '@stores/userStore'
import { useProfileCompleteness } from '@/composables/useProfileCompleteness'
import {
  MenuOutlined,
  CloseOutlined,
  UserOutlined,
  CrownOutlined,
  HeartOutlined,
} from '@ant-design/icons-vue'

const route = useRoute()
const userStore = useUserStore()
const isMobileMenuOpen = ref(false)
const isPlanDropdownOpen = ref(false)

// Profile completeness for the unified header chip (see template: shows a
// progress ring until the profile is complete, then "Go Pro"/"Pro" —
// previously this and the "Go Pro" pill were two separate chips shown
// side by side regardless of each other's state.
const { profileCompleteness: profileProgress } = useProfileCompleteness()

const primaryNav = [
  { name: 'Places', path: '/attractions', icon: '🗺️' },
  { name: 'Festivals', path: '/festivals', icon: '🎉' },
  { name: 'Heritage', path: '/heritage', icon: '🏛️' },
  { name: 'Guides', path: '/guides', icon: '📚' },
]

const planNav = [
  { name: 'Visa Guide', path: '/visa', icon: '🛂' },
  { name: 'Visa Countdown', path: '/visa-countdown', icon: '⏳' },
  { name: 'TDAC Form', path: '/tdac', icon: '📝' },
  { name: 'Onward Ticket', path: '/onward-ticket', icon: '✈️' },
  { name: 'Phrasebook', path: '/phrasebook', icon: '🗣️' },
  { name: 'Good to Know', path: '/warnings', icon: '💡' },
  { name: 'Emergency Contacts', path: '/emergency', icon: '🆘' },
]

const isActiveRoute = (path: string) => {
  return route.path === path || route.path.startsWith(path + '/')
}

const isPlanNavActive = computed(() => {
  return planNav.some(item => isActiveRoute(item.path))
})

const toggleMobileMenu = () => {
  isMobileMenuOpen.value = !isMobileMenuOpen.value
}

const closeMobileMenu = () => {
  isMobileMenuOpen.value = false
}

const togglePlanDropdown = () => {
  isPlanDropdownOpen.value = !isPlanDropdownOpen.value
}

const closePlanDropdown = () => {
  isPlanDropdownOpen.value = false
}

// Close Plan dropdown when clicking outside
const handleOutsideClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement
  if (!target.closest('[data-plan-dropdown]')) {
    isPlanDropdownOpen.value = false
  }
}

const headerEl = ref<HTMLElement | null>(null)
const menuButtonEl = ref<HTMLButtonElement | null>(null)
const planButtonEl = ref<HTMLButtonElement | null>(null)

// Escape closes the open menu or Plan dropdown. If focus was inside it, focus goes back to the
// button that opened it (the focused link disappears with the menu).
const handleKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Escape') return
  if (isMobileMenuOpen.value) {
    const focusInHeader = headerEl.value?.contains(document.activeElement) ?? false
    closeMobileMenu()
    if (focusInHeader) menuButtonEl.value?.focus()
  }
  if (isPlanDropdownOpen.value) {
    const focusInDropdown = !!document.activeElement?.closest('[data-plan-dropdown]')
    closePlanDropdown()
    if (focusInDropdown) planButtonEl.value?.focus()
  }
}

// Tabbing out closes them: the open menu covers the page, so the next Tab stop would sit hidden
// behind it. Only when focus moves to another element (not when the window loses focus).
const handleFocusOut = (event: FocusEvent) => {
  const next = event.relatedTarget as HTMLElement | null
  if (!next) return
  if (isMobileMenuOpen.value && !headerEl.value?.contains(next)) closeMobileMenu()
  if (isPlanDropdownOpen.value && !next.closest('[data-plan-dropdown]')) closePlanDropdown()
}

// Browser Back/Forward with a menu open: close it on the new page (links close it themselves).
const handlePopState = () => {
  closeMobileMenu()
  closePlanDropdown()
}

onMounted(() => {
  document.addEventListener('click', handleOutsideClick)
  document.addEventListener('keydown', handleKeydown)
  window.addEventListener('popstate', handlePopState)
})

onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick)
  document.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('popstate', handlePopState)
})
</script>

<template>
  <header
    ref="headerEl"
    class="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-gray-100"
    @focusout="handleFocusOut"
  >
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16 md:h-20">
        <!-- Logo -->
        <RouterLink
          to="/"
          class="flex items-center gap-3 group"
          @click="closeMobileMenu"
        >
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center shadow-thai group-hover:shadow-thai-lg transition-shadow">
            <span class="text-xl">🌴</span>
          </div>
          <div class="hidden sm:block">
            <span class="text-lg font-display font-bold text-gray-900">
              HappyRoam
            </span>
            <p class="text-xs text-primary-600 font-medium -mt-0.5">
              Thailand
            </p>
          </div>
        </RouterLink>

        <!-- Desktop Navigation, from 1024 px (lg). The row needs ~975 px: from 768 px (md, its
             old start) it made the page ~120 px wider than an iPad in portrait and pushed the
             saved/profile buttons off screen (T-0636, Nov 24 2026); tablets in portrait now
             get the phone header with the menu button. -->
        <nav class="hidden lg:flex items-center gap-1">
          <!-- Primary discovery links -->
          <RouterLink
            v-for="item in primaryNav"
            :key="item.path"
            :to="item.path"
            class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200"
            :class="[
              isActiveRoute(item.path)
                ? 'bg-primary-50 text-primary-700'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            ]"
          >
            <span class="mr-1.5">{{ item.icon }}</span>
            {{ item.name }}
          </RouterLink>

          <!-- Plan dropdown -->
          <div class="relative" data-plan-dropdown>
            <button
              ref="planButtonEl"
              :aria-expanded="isPlanDropdownOpen"
              @click.stop="togglePlanDropdown"
              class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-1"
              :class="[
                isPlanNavActive || isPlanDropdownOpen
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              ]"
            >
              <span class="mr-1">🗓️</span>
              Plan
              <svg
                class="w-3.5 h-3.5 ml-0.5 transition-transform duration-200"
                :class="{ 'rotate-180': isPlanDropdownOpen }"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            <!-- Dropdown panel -->
            <Transition
              enter-active-class="transition duration-150 ease-out"
              enter-from-class="opacity-0 scale-95 -translate-y-1"
              enter-to-class="opacity-100 scale-100 translate-y-0"
              leave-active-class="transition duration-100 ease-in"
              leave-from-class="opacity-100 scale-100 translate-y-0"
              leave-to-class="opacity-0 scale-95 -translate-y-1"
            >
              <div
                v-if="isPlanDropdownOpen"
                class="absolute top-full left-0 mt-2 bg-white shadow-lg rounded-xl border border-gray-100 p-2 min-w-[200px] z-50"
              >
                <RouterLink
                  v-for="item in planNav"
                  :key="item.path"
                  :to="item.path"
                  class="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200"
                  :class="[
                    isActiveRoute(item.path)
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  ]"
                  @click="closePlanDropdown"
                >
                  <span>{{ item.icon }}</span>
                  {{ item.name }}
                </RouterLink>
              </div>
            </Transition>
          </div>

          <!-- About link -->
          <RouterLink
            to="/about"
            class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200"
            :class="[
              isActiveRoute('/about')
                ? 'bg-primary-50 text-primary-700'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            ]"
          >
            About
          </RouterLink>
        </nav>

        <!-- Right side actions -->
        <div class="flex items-center gap-3">
          <!-- Unified status chip: one slot instead of two side-by-side chips.
               Profile incomplete -> progress ring (regardless of Pro status).
               Profile complete + not Pro -> "Go Pro". Profile complete + Pro -> "Pro". -->
          <RouterLink
            v-if="!userStore.hasProfile"
            to="/profile"
            class="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 hover:bg-gray-200 transition-all"
            title="Complete your profile"
            @click="closeMobileMenu"
          >
            <svg class="w-5 h-5 -rotate-90" viewBox="0 0 36 36">
              <circle
                cx="18" cy="18" r="14"
                fill="none"
                stroke="#e5e7eb"
                stroke-width="3"
              />
              <circle
                cx="18" cy="18" r="14"
                fill="none"
                stroke="#f43f5e"
                stroke-width="3"
                stroke-linecap="round"
                :stroke-dasharray="`${profileProgress * 0.88} 100`"
                class="transition-all duration-300"
              />
            </svg>
            <span class="text-xs font-medium text-gray-600">{{ profileProgress }}%</span>
          </RouterLink>
          <RouterLink
            v-else-if="!userStore.isPro"
            to="/dashboard"
            class="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-primary-500 to-accent-500 text-white text-sm font-medium rounded-full hover:shadow-lg transition-shadow"
            @click="closeMobileMenu"
          >
            <CrownOutlined class="text-xs" />
            <span>Go Pro</span>
          </RouterLink>
          <div
            v-else
            class="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-primary-100 to-accent-100 text-primary-700 text-sm font-semibold rounded-full"
          >
            <CrownOutlined class="text-xs" />
            <span>Pro</span>
          </div>

          <!-- Saved Places -->
          <RouterLink
            to="/saved"
            class="hidden sm:flex w-9 h-9 rounded-full bg-gray-100 items-center justify-center text-gray-600 hover:bg-rose-50 hover:text-rose-500 transition-colors"
            title="Saved Places"
            @click="closeMobileMenu"
          >
            <HeartOutlined />
          </RouterLink>

          <!-- Profile / Dashboard — with incomplete indicator dot on mobile -->
          <RouterLink
            to="/dashboard"
            class="relative w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-primary-50 hover:text-primary-600 transition-colors"
            @click="closeMobileMenu"
          >
            <UserOutlined />
            <!-- Profile incomplete dot (mobile only — sm+ shows the chip above) -->
            <span
              v-if="!userStore.hasProfile"
              class="absolute -top-0.5 -right-0.5 w-3 h-3 bg-primary-500 rounded-full border-2 border-white sm:hidden"
            />
          </RouterLink>

          <!-- Mobile menu button -->
          <button
            ref="menuButtonEl"
            :aria-label="isMobileMenuOpen ? 'Close menu' : 'Open menu'"
            :aria-expanded="isMobileMenuOpen"
            @click="toggleMobileMenu"
            class="lg:hidden w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200 transition-colors"
          >
            <MenuOutlined v-if="!isMobileMenuOpen" />
            <CloseOutlined v-else />
          </button>
        </div>
      </div>
    </div>

    <!-- Mobile Navigation -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div
        v-if="isMobileMenuOpen"
        class="mobile-menu-panel lg:hidden absolute top-full left-0 right-0 bg-white border-b border-gray-100 shadow-lg"
      >
        <nav class="py-3">
          <!-- Discover section -->
          <div class="text-[11px] font-semibold uppercase tracking-wider text-gray-400 px-4 pt-4 pb-1">Discover</div>
          <div class="px-3 space-y-0.5">
            <RouterLink
              v-for="item in primaryNav"
              :key="item.path"
              :to="item.path"
              class="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-all"
              :class="[
                isActiveRoute(item.path)
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-50'
              ]"
              @click="closeMobileMenu"
            >
              <span class="text-xl">{{ item.icon }}</span>
              {{ item.name }}
            </RouterLink>
          </div>

          <!-- Plan Your Trip section -->
          <div class="text-[11px] font-semibold uppercase tracking-wider text-gray-400 px-4 pt-4 pb-1">Plan Your Trip</div>
          <div class="px-3 space-y-0.5">
            <RouterLink
              v-for="item in planNav"
              :key="item.path"
              :to="item.path"
              class="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-all"
              :class="[
                isActiveRoute(item.path)
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-50'
              ]"
              @click="closeMobileMenu"
            >
              <span class="text-xl">{{ item.icon }}</span>
              {{ item.name }}
            </RouterLink>
          </div>

          <!-- My Account section -->
          <div class="text-[11px] font-semibold uppercase tracking-wider text-gray-400 px-4 pt-4 pb-1">My Account</div>
          <div class="px-3 space-y-0.5">
            <RouterLink
              to="/dashboard"
              class="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-all"
              :class="[
                isActiveRoute('/dashboard')
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-50'
              ]"
              @click="closeMobileMenu"
            >
              <span class="text-xl">👤</span>
              My Dashboard
            </RouterLink>
            <RouterLink
              to="/saved"
              class="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-all"
              :class="[
                isActiveRoute('/saved')
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-50'
              ]"
              @click="closeMobileMenu"
            >
              <span class="text-xl">❤️</span>
              Saved Places
            </RouterLink>
            <RouterLink
              to="/profile"
              class="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-all"
              :class="[
                isActiveRoute('/profile')
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-50'
              ]"
              @click="closeMobileMenu"
            >
              <span class="text-xl">⚙️</span>
              My Profile
            </RouterLink>
          </div>
        </nav>
      </div>
    </Transition>
  </header>
</template>

<style scoped>
/* The open phone menu (~950 px tall) never fits a phone held sideways, nor fully a normal phone
   (the bottom links sat below the screen); the header is sticky, so scrolling the page never
   reached them. It now scrolls inside and ends at the screen's bottom edge (it starts 64 px
   down, 80 px from md). When it fits it looks the same. */
.mobile-menu-panel {
  max-height: calc(100vh - 64px);
  max-height: calc(100dvh - 64px);
  overflow-y: auto;
  overscroll-behavior: contain;
}
@media (min-width: 768px) {
  .mobile-menu-panel {
    max-height: calc(100vh - 80px);
    max-height: calc(100dvh - 80px);
  }
}
</style>
