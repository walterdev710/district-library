// Image slider for the top block: autoplay, previous/next arrows, dots,
// pause button, keyboard arrows. It pauses while the pointer or focus is on it.

import { escapeHTML } from '../core/dom.js';

export function sliderHTML(slides) {
  const items = slides.map((slide, i) => `
    <li class="slider__slide" data-slide aria-roledescription="slide" aria-label="${i + 1} of ${slides.length}">
      <img class="slider__image" src="${escapeHTML(slide.image)}" alt="${escapeHTML(slide.alt)}" ${i ? 'loading="lazy"' : ''}>
      <div class="slider__caption">
        <p class="slider__title">${escapeHTML(slide.title)}</p>
        <p class="slider__text">${escapeHTML(slide.text)}</p>
        <a class="slider__link" href="${escapeHTML(slide.link.href)}">${escapeHTML(slide.link.label)}</a>
      </div>
    </li>`).join('');

  const dots = slides.map((slide, i) => `
    <button class="slider__dot" type="button" data-slide-to="${i}" aria-label="Show slide ${i + 1}: ${escapeHTML(slide.title)}"></button>`).join('');

  return `
    <ul class="slider__track" aria-live="off">${items}</ul>
    <button class="slider__arrow slider__arrow--prev" type="button" data-slide-prev aria-label="Previous slide"><svg class="slider__chevron" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><polyline points="15.5 5 8.5 12 15.5 19"/></svg></button>
    <button class="slider__arrow slider__arrow--next" type="button" data-slide-next aria-label="Next slide"><svg class="slider__chevron" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><polyline points="8.5 5 15.5 12 8.5 19"/></svg></button>
    <div class="slider__controls">
      <div class="slider__dots">${dots}</div>
      <button class="slider__toggle" type="button" data-slide-toggle>Pause</button>
    </div>`;
}

export function createSlider(root, slides, interval) {
  root.innerHTML = sliderHTML(slides);
  root.hidden = false;
  const items = [...root.querySelectorAll('[data-slide]')];
  const dots = [...root.querySelectorAll('[data-slide-to]')];
  const toggle = root.querySelector('[data-slide-toggle]');
  let index = 0;
  let timer = null;
  let paused = false; // by the reader, with the Pause button
  let held = false; // while the pointer or focus is on the slider

  function show(next) {
    index = (next + items.length) % items.length;
    items.forEach((item, i) => {
      item.classList.toggle('slider__slide--active', i === index);
      item.setAttribute('aria-hidden', String(i !== index));
      item.querySelector('a').tabIndex = i === index ? 0 : -1;
    });
    dots.forEach((dot, i) => dot.classList.toggle('slider__dot--active', i === index));
  }

  function schedule() {
    clearInterval(timer);
    timer = paused || held ? null : setInterval(() => show(index + 1), interval);
  }

  function go(next) {
    show(next);
    schedule();
  }

  function setPaused(value) {
    paused = value;
    toggle.textContent = paused ? 'Play' : 'Pause';
    toggle.setAttribute('aria-pressed', String(paused));
    root.querySelector('[aria-live]').setAttribute('aria-live', paused ? 'polite' : 'off');
    schedule();
  }

  function hold(value) {
    held = value;
    schedule();
  }

  root.querySelector('[data-slide-prev]').addEventListener('click', () => go(index - 1));
  root.querySelector('[data-slide-next]').addEventListener('click', () => go(index + 1));
  dots.forEach((dot) => dot.addEventListener('click', () => go(Number(dot.dataset.slideTo))));
  toggle.addEventListener('click', () => setPaused(!paused));
  root.addEventListener('mouseenter', () => hold(true));
  root.addEventListener('mouseleave', () => hold(false));
  root.addEventListener('focusin', () => hold(true));
  root.addEventListener('focusout', (event) => hold(root.contains(event.relatedTarget)));
  root.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') go(index - 1);
    if (event.key === 'ArrowRight') go(index + 1);
  });

  show(0);
  setPaused(false);

  return {
    get index() {
      return index;
    },
    get playing() {
      return timer !== null;
    },
    go,
    setPaused,
  };
}
