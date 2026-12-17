// Thin wrapper around <dialog>, shared by the checkout form and the lightbox.

export function openModal(dialog) {
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}

export function closeModal(dialog) {
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
}

// Closes the dialog on a click on its backdrop and on any [data-modal-close].
export function bindModalClose(dialog) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('[data-modal-close]')) closeModal(dialog);
  });
}
