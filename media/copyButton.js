/* eslint-env browser */
(function () {
  'use strict';

  /**
   * <pre> 要素にコピーボタンを追加する
   * @param {HTMLElement} pre
   */
  function addCopyButton(pre) {
    // 既にボタンが追加済みの場合はスキップ
    if (pre.querySelector('.copy-button')) {
      return;
    }

    const button = document.createElement('button');
    button.className = 'copy-button';
    button.setAttribute('aria-label', 'コードをコピー');
    button.innerHTML = '&#x1F4CB; Copy';

    button.addEventListener('click', async () => {
      const codeEl = pre.querySelector('code');
      const text = (codeEl ? codeEl.innerText : pre.innerText).trimEnd();

      try {
        await navigator.clipboard.writeText(text);
        // 成功フィードバック
        button.innerHTML = '&#x2705; Copied!';
        button.classList.add('copied');
        setTimeout(() => {
          button.innerHTML = '&#x1F4CB; Copy';
          button.classList.remove('copied');
        }, 2000);
      } catch (err) {
        // 開発時のデバッグ用（本番ではユーザーには見えない）
        console.warn('Failed to copy to clipboard:', err);
        // 失敗フィードバック
        button.innerHTML = '&#x274C; Failed';
        button.classList.add('failed');
        setTimeout(() => {
          button.innerHTML = '&#x1F4CB; Copy';
          button.classList.remove('failed');
        }, 2000);
      }
    });

    pre.appendChild(button);
  }

  /**
   * ページ内の全 <pre> 要素にコピーボタンを追加する
   */
  function addCopyButtonsToAll() {
    document.querySelectorAll('pre').forEach((pre) => {
      addCopyButton(/** @type {HTMLElement} */ (pre));
    });
  }

  // 初回実行
  addCopyButtonsToAll();

  // MutationObserver で動的に追加された <pre> にも対応
  const observer = new MutationObserver((mutations) => {
    let needsUpdate = false;
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = /** @type {Element} */ (node);
          if (el.tagName === 'PRE' || el.querySelector('pre')) {
            needsUpdate = true;
            break;
          }
        }
      }
      if (needsUpdate) break;
    }
    if (needsUpdate) {
      addCopyButtonsToAll();
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
})();
