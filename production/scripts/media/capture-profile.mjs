// Installed for every document, including documents created by later navigations.
export async function applyCaptureProfile(context, { cursor = false } = {}) {
  await context.addInitScript(({ cursor }) => {
    const install = () => {
      if (!document.head) return;
      if (!document.getElementById('cinematic-clean-style')) {
        const style = document.createElement('style');
        style.id = 'cinematic-clean-style';
        style.textContent = `
          nextjs-portal { display: none !important; }
          html, body, * { scrollbar-width: none !important; }
          html::-webkit-scrollbar, body::-webkit-scrollbar, *::-webkit-scrollbar { display: none !important; }
        `;
        document.head.appendChild(style);
      }
      if (cursor && document.body && !document.getElementById('cinematic-clean-cursor')) {
        const dot = document.createElement('div');
        dot.id = 'cinematic-clean-cursor';
        dot.style.cssText = 'position:fixed;left:0;top:0;width:14px;height:14px;border-radius:50%;background:white;box-shadow:0 1px 5px #0008;pointer-events:none;z-index:2147483647;transform:translate(-100px,-100px)';
        document.body.appendChild(dot);
        document.addEventListener('mousemove', event => {
          dot.style.transform = `translate(${event.clientX - 7}px, ${event.clientY - 7}px)`;
        }, { passive: true });
      }
    };
    const observer = new MutationObserver(() => {
      install();
      if (document.head && (!cursor || document.body)) observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });
    install();
    if (document.head && (!cursor || document.body)) observer.disconnect();
  }, { cursor });
}


