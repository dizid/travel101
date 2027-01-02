// T-1230: without VITE_TRIP_PASS_PREVIEW (the live build) nothing of the Trip Pass shows.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

async function routePaths() {
  vi.resetModules()
  return (await import('@/router/routes')).default.map(route => route.path)
}

describe('Trip Pass switch', () => {
  it('has no preview page in a normal build', async () => {
    expect(await routePaths()).not.toContain('/preview/trip-pass')
  })

  it('only turns on with the exact value "true"', async () => {
    vi.stubEnv('VITE_TRIP_PASS_PREVIEW', 'false')
    expect(await routePaths()).not.toContain('/preview/trip-pass')
    vi.stubEnv('VITE_TRIP_PASS_PREVIEW', 'true')
    expect(await routePaths()).toContain('/preview/trip-pass')
  })

  it('keeps the normal upgrade window', async () => {
    const { default: UpgradeModal } = await import('@/components/ui/UpgradeModal.vue')
    const wrapper = mount(UpgradeModal, {
      props: { isOpen: true },
      global: { stubs: { BodyTeleport: { template: '<div><slot /></div>' } } },
    })
    expect(wrapper.text()).toContain('Start Free Trial')
    expect(wrapper.text()).not.toContain('Trip Pass')
    expect(wrapper.text()).not.toContain('needs Marc')
  })
})
