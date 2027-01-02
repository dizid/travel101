// The two ways to buy Pro: one-off Trip Pass first, monthly second, each to its own checkout.
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createErrorResponse, createMockResponse, mockFetch, mockLocation } from '@/test/setup'
import { useUserStore } from '@/stores/userStore'
import TripPassOffer from './TripPassOffer.vue'
import UpgradeModal from '@/components/ui/UpgradeModal.vue'
import ProGate from '@/components/ui/ProGate.vue'

vi.mock('vue-router', () => ({ useRouter: () => ({ back: vi.fn() }) }))

const global = { stubs: { BodyTeleport: { template: '<div><slot /></div>' } } }
const mountOffer = () => mount(TripPassOffer, { props: { groupName: 'test' } })
const sentAction = () => JSON.parse(mockFetch.mock.calls[0][1].body).action

describe('Trip Pass offer', () => {
  beforeEach(() => useUserStore().setAuthUser('user-123'))

  it('selects the one-off pass first, with its price and "No subscription", and monthly Pro second', () => {
    const wrapper = mountOffer()
    const radios = wrapper.findAll<HTMLInputElement>('input[type="radio"]')
    expect(radios.map(radio => radio.element.value)).toEqual(['trip-pass', 'pro-monthly'])
    expect(radios[0].element.checked).toBe(true)
    expect(wrapper.text()).toContain('$12.90')
    expect(wrapper.text()).toContain('No subscription, no auto-renewal')
    expect(wrapper.text()).not.toMatch(/needs Marc|preview|9\.90/i)
  })

  it('buys the pass by default', async () => {
    mockFetch.mockResolvedValueOnce(createMockResponse({ url: 'https://checkout.stripe.com/pay/pass' }))
    await mountOffer().get('[data-testid="pro-checkout"]').trigger('click')
    await flushPromises()
    expect(sentAction()).toBe('create-trip-pass-checkout')
    expect(mockLocation.href).toBe('https://checkout.stripe.com/pay/pass')
  })

  it('buys monthly Pro when that is chosen', async () => {
    mockFetch.mockResolvedValueOnce(createMockResponse({ url: 'https://checkout.stripe.com/pay/month' }))
    const wrapper = mountOffer()
    await wrapper.findAll('input')[1].setValue()
    await wrapper.get('[data-testid="pro-checkout"]').trigger('click')
    await flushPromises()
    expect(sentAction()).toBe('create-checkout')
  })

  it('says so when the checkout cannot start', async () => {
    mockFetch.mockResolvedValueOnce(createErrorResponse('The Trip Pass is not on sale right now. You have not been charged.', 503))
    const wrapper = mountOffer()
    await wrapper.get('[data-testid="pro-checkout"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('You have not been charged')
  })

  it.each([
    ['upgrade window', () => mount(UpgradeModal, { props: { isOpen: true }, global })],
    ['Pro page gate', () => mount(ProGate, { props: { featureName: 'Test' }, global })],
  ])('shows both offers in the %s', (_name, mountIt) => {
    const wrapper = mountIt()
    expect(wrapper.text()).toContain('Thailand Trip Pass')
    expect(wrapper.text()).toContain('Pro monthly')
    expect(wrapper.find('[data-testid="pro-checkout"]').exists()).toBe(true)
  })
})
