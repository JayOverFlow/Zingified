import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'

// jsdom does not implement HTMLDialogElement.showModal / close natively.
// Polyfill at the browser DOM boundary so native <dialog> modals work in RTL tests,
// while Playwright verifies real Chromium top-layer and Esc dismissal.
beforeEach(() => {
  localStorage.clear()

  if (typeof HTMLDialogElement !== 'undefined') {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute('open', '')
      const auto = this.querySelector<HTMLElement>('[autofocus]')
      if (auto) {
        auto.focus()
      }
    }
    HTMLDialogElement.prototype.close = function close(returnValue?: string) {
      if (returnValue !== undefined) {
        this.returnValue = returnValue
      }
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    }
  }
})

afterEach(() => {
  cleanup()
})
