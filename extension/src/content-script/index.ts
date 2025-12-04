import browser from 'webextension-polyfill';
import './content.css';

const createToast = (() => {
  let container: HTMLDivElement | null = null;

  return (text: string, variant: 'info' | 'success' | 'error' = 'info') => {
    if (!container) {
      container = document.createElement('div');
      container.dataset.ffToastContainer = 'true';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `ff-toast ff-toast--${variant}`;
    toast.textContent = text;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('ff-toast--hide');
      toast.addEventListener(
        'transitionend',
        () => toast.remove(),
        { once: true },
      );
    }, 2500);
  };
})();

browser.runtime.onMessage.addListener(async (message) => {
  if (message?.type === 'FF_GENERATE_FROM_SELECTION') {
    createToast('Selection sent to FluentFlash', 'info');
    window.dispatchEvent(
      new CustomEvent('ff:selection', { detail: message.payload }),
    );
  }
});

window.addEventListener('ff:flashcard-ready', (event) => {
  const detail = (event as CustomEvent<string>).detail;
  createToast(detail, 'success');
});

