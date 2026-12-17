// jsdom has no scrolling; the app only asks to scroll back to the top.
if (!Element.prototype.scrollTo) {
  Element.prototype.scrollTo = function scrollTo() {};
}
