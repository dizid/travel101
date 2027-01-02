// T-1230: the Trip Pass preview (build with VITE_TRIP_PASS_PREVIEW=true) marks every new price,
// selects the one-off pass first and can't start a payment.
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { mockFetch, mockLocation } from '@/test/setup'
import { useUserStore } from '@/stores/userStore'
import { PASS_OFFERS } from '@/data/tripPass'

vi.mock('@/data/tripPass', async importOriginal => ({
  ...(await importOriginal<typeof import('@/data/tripPass')>()),
  TRIP_PASS_PREVIEW: true,
}))

import TripPassOffer from './TripPassOffer.vue'
import UpgradeModal from '@/components/ui/UpgradeModal.vue'
import ProGate from '@/components/ui/ProGate.vue'
import TripPassPreviewView from '@/views/TripPassPreviewView.vue'
import { useSubscription } from '@/composables/useSubscription'

vi.mock('@unhead/vue', () => ({ useHead: vi.fn() }))
vi.mock('vue-router', () => ({ useRouter: () => ({ back: vi.fn() }) }))

const global = { stubs: { BodyTeleport: { template: '<div><slot /></div>' }, RouterLink: { template: '<a><slot /></a>' } } }

describe('Trip Pass preview', () => {
  it('selects the one-off pass first, with "No subscription", and monthly Pro second', () => {
    const wrapper = mount(TripPassOffer, { props: { groupName: 'test' } })
    const radios = wrapper.findAll<HTMLInputElement>('input[type="radio"]')
    expect(radios.map(radio => radio.element.value)).toEqual(['trip-pass', 'pro-monthly'])
    expect(radios[0].element.checked).toBe(true)
    expect(wrapper.text()).toContain('No subscription, no auto-renewal')
  })

  it('marks every offer except the existing monthly plan with "needs Marc"', () => {
    expect(PASS_OFFERS.filter(offer => !offer.needsMarc).map(offer => offer.id)).toEqual(['pro-monthly'])
    const labels = mount(TripPassOffer, { props: { groupName: 'test' } }).findAll('label')
    PASS_OFFERS.forEach((offer, index) => {
      expect(labels[index].text()).toContain(offer.price)
      expect(labels[index].find('[data-testid="needs-marc"]').exists()).toBe(offer.needsMarc)
    })
  })

  it('keeps the buy button disabled for both offers', async () => {
    const wrapper = mount(TripPassOffer, { props: { groupName: 'test' } })
    const button = wrapper.get<HTMLButtonElement>('[data-testid="trip-pass-checkout"]')
    expect(button.element.disabled).toBe(true)
    await wrapper.findAll('input')[1].setValue()
    expect(button.text()).toContain('Pro monthly')
    expect(button.element.disabled).toBe(true)
  })

  it.each([
    ['upgrade window', () => mount(UpgradeModal, { props: { isOpen: true }, global })],
    ['Pro page gate', () => mount(ProGate, { props: { featureName: 'Test' }, global })],
  ])('shows the offer in the %s, without the live trial button', (_name, mountIt) => {
    const wrapper = mountIt()
    expect(wrapper.find('[data-testid="trip-pass-checkout"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('needs Marc')
    expect(wrapper.text()).not.toMatch(/Start (7-Day )?Free Trial/)
  })

  it('renders the preview page with the offer, the offline pack and their markers', () => {
    const wrapper = mount(TripPassPreviewView, { global })
    expect(wrapper.get('h1').text()).toBe('Thailand Trip Pass')
    expect(wrapper.text()).toContain('Download Offline Trip Pack (PDF)')
    expect(wrapper.findAll('[data-testid="needs-marc"]').map(badge => badge.text())).toEqual([
      'needs Marc: new offer and price',
      'needs Marc: new paid feature',
    ])
  })

  it('never calls the payment API, also for a signed-in user', async () => {
    useUserStore().setAuthenticated(true)
    const { startCheckout, openPortal } = useSubscription()
    await startCheckout()
    await openPortal()
    expect(mockFetch).not.toHaveBeenCalled()
    expect(mockLocation.href).toBe('')
  })
})
