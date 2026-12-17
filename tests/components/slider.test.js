import { sliderHTML, createSlider } from '../../src/js/components/slider.js';
import { click, data } from '../helpers.js';

const slides = data.slides;

function setup() {
  document.body.innerHTML = '<section data-slider hidden></section><button id="outside"></button>';
  const root = document.querySelector('[data-slider]');
  return { root, slider: createSlider(root, slides, 1000) };
}

const active = (root) => [...root.querySelectorAll('[data-slide]')].findIndex((s) => s.classList.contains('slider__slide--active'));

describe('sliderHTML', () => {
  test('one slide and one dot per item; only the first image loads eagerly', () => {
    document.body.innerHTML = sliderHTML(slides);
    expect(document.querySelectorAll('[data-slide]')).toHaveLength(slides.length);
    expect(document.querySelectorAll('[data-slide-to]')).toHaveLength(slides.length);
    expect(document.querySelectorAll('img[loading="lazy"]')).toHaveLength(slides.length - 1);
  });

  test('arrows are labelled buttons with a symmetric SVG chevron, not a text glyph', () => {
    document.body.innerHTML = sliderHTML(slides);
    const prev = document.querySelector('[data-slide-prev]');
    const next = document.querySelector('[data-slide-next]');
    expect(prev.getAttribute('aria-label')).toBe('Previous slide');
    expect(next.getAttribute('aria-label')).toBe('Next slide');
    for (const button of [prev, next]) {
      expect(button.textContent.trim()).toBe('');
      expect(button.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
      const xs = button.querySelector('polyline').getAttribute('points').split(' ').filter((_, i) => i % 2 === 0).map(Number);
      expect((Math.min(...xs) + Math.max(...xs)) / 2).toBe(12); // centred in the 24-wide box
    }
  });
});

describe('createSlider', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('shows the first slide and plays automatically', () => {
    const { root, slider } = setup();
    expect(root.hidden).toBe(false);
    expect(active(root)).toBe(0);
    expect(slider.playing).toBe(true);
    jest.advanceTimersByTime(1000);
    expect(slider.index).toBe(1);
    expect(root.querySelectorAll('[data-slide]')[0].getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelectorAll('[data-slide-to]')[1].classList.contains('slider__dot--active')).toBe(true);
  });

  test('arrows and dots move between slides and wrap around', () => {
    const { root, slider } = setup();
    click(root.querySelector('[data-slide-prev]'));
    expect(slider.index).toBe(slides.length - 1);
    click(root.querySelector('[data-slide-next]'));
    expect(slider.index).toBe(0);
    click(root.querySelectorAll('[data-slide-to]')[2]);
    expect(active(root)).toBe(2);
  });

  test('Pause stops autoplay, Play starts it again', () => {
    const { root, slider } = setup();
    const toggle = root.querySelector('[data-slide-toggle]');
    click(toggle);
    expect(toggle.textContent).toBe('Play');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    jest.advanceTimersByTime(5000);
    expect(slider.index).toBe(0);
    click(toggle);
    expect(toggle.textContent).toBe('Pause');
    jest.advanceTimersByTime(1000);
    expect(slider.index).toBe(1);
  });

  test('holds while the pointer is over it', () => {
    const { root, slider } = setup();
    root.dispatchEvent(new MouseEvent('mouseenter'));
    jest.advanceTimersByTime(3000);
    expect(slider.index).toBe(0);
    root.dispatchEvent(new MouseEvent('mouseleave'));
    jest.advanceTimersByTime(1000);
    expect(slider.index).toBe(1);
  });

  test('holds while focus is inside it', () => {
    const { root, slider } = setup();
    const next = root.querySelector('[data-slide-next]');
    root.dispatchEvent(new FocusEvent('focusin'));
    expect(slider.playing).toBe(false);
    root.dispatchEvent(new FocusEvent('focusout', { relatedTarget: next }));
    expect(slider.playing).toBe(false);
    root.dispatchEvent(new FocusEvent('focusout', { relatedTarget: document.querySelector('#outside') }));
    expect(slider.playing).toBe(true);
  });

  test('arrow keys change slides, other keys do nothing', () => {
    const { root, slider } = setup();
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(slider.index).toBe(1);
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(slider.index).toBe(0);
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(slider.index).toBe(0);
  });

  test('only the visible slide link can be focused', () => {
    const { root } = setup();
    const links = root.querySelectorAll('.slider__link');
    expect(links[0].tabIndex).toBe(0);
    expect(links[1].tabIndex).toBe(-1);
  });
});
