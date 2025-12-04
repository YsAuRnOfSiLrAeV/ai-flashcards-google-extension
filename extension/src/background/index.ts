import browser from 'webextension-polyfill';

const CONTEXT_MENU_ID = 'fluentflash-generate';

browser.runtime.onInstalled.addListener(() => {
  browser.contextMenus.create({
    id: CONTEXT_MENU_ID,
    title: 'Create flashcards from selection',
    contexts: ['selection'],
  });
});

browser.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== CONTEXT_MENU_ID || !info.selectionText || !tab?.id) {
    return;
  }

  try {
    await browser.storage.local.set({
      ffPendingSelection: {
        text: info.selectionText,
        source: tab.url ?? 'unknown',
        createdAt: Date.now(),
      },
    });

    await browser.tabs.sendMessage(tab.id, {
      type: 'FF_GENERATE_FROM_SELECTION',
      payload: info.selectionText,
    });
  } catch (error) {
    console.error('Failed to send message to content script', error);
  }
});

browser.runtime.onMessage.addListener(async (message) => {
  if (message?.type === 'FF_PING') {
    return { ok: true };
  }
  return undefined;
});

