// Short message at the bottom of the screen. tone: "info" or "error".

export function createToast(element, duration) {
  let timer;
  return function show(message, tone = 'info') {
    element.textContent = message;
    element.className = `toast toast--${tone}`;
    element.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => {
      element.hidden = true;
    }, duration);
  };
}
