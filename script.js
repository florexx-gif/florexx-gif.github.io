(function () {
  'use strict';

  var nav = document.querySelector('.site-nav');
  var header = document.querySelector('.site-header');

  if (!nav || !header) {
    return;
  }

  var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
  var sections = links.map(function (link) {
    return document.querySelector(link.getAttribute('href'));
  });
  var ticking = false;

  function setActive(id) {
    links.forEach(function (link) {
      var isActive = link.getAttribute('href') === '#' + id;

      link.classList.toggle('is-active', isActive);

      if (isActive) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function updateActive() {
    var threshold = header.offsetHeight + window.innerHeight * 0.28;
    var currentId = '';
    var pageIsAtBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;

    sections.forEach(function (section, index) {
      if (section && section.getBoundingClientRect().top <= threshold) {
        currentId = links[index].getAttribute('href').slice(1);
      }
    });

    if (pageIsAtBottom) {
      currentId = 'contact';
    }

    setActive(currentId);
    ticking = false;
  }

  function requestUpdate() {
    if (ticking) {
      return;
    }

    ticking = true;
    window.requestAnimationFrame(updateActive);
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  window.addEventListener('load', updateActive);

  requestUpdate();
})();
