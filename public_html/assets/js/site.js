/* odhranroche.com — site behaviour. Each block checks that its elements exist, so this one file is safe on every page. */
(function () {
  // Copy email: copies on click and announces "Copied"; if copying isn't allowed, selects the address instead.
  document.querySelectorAll('.copy-email').forEach(function (btn) {
    var addr = btn.getAttribute('data-email');
    var status = btn.querySelector('.done');
    var timer;
    var flash = function () {
      btn.classList.add('copied');
      if (status) { status.textContent = 'Copied'; }
      clearTimeout(timer);
      timer = setTimeout(function () {
        btn.classList.remove('copied');
        if (status) { status.textContent = ''; }
      }, 1800);
    };
    var select = function () {
      var r = document.createRange();
      r.selectNodeContents(btn.firstElementChild);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
    };
    btn.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(addr).then(flash, select);
      } else { select(); }
    });
  });

  // Header hairline once the page has scrolled.
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Image viewer: screenshots open in a dialog. Without JavaScript the link opens the image itself.
  var shots = document.querySelectorAll('.shot a');
  if (shots.length && typeof HTMLDialogElement === 'function') {
    var dlg = document.createElement('dialog');
    dlg.className = 'viewer';
    dlg.setAttribute('aria-label', 'Enlarged image');
    // Slides from a slideshow also get Previous and Next buttons (and the arrow keys) in the viewer.
    dlg.innerHTML = '<div class="viewer-inner"><button class="btn viewer-close" type="button">Close</button><img alt=""><p></p>' +
      '<div class="viewer-nav" hidden><button class="btn" type="button" data-vprev>Previous<span class="visually-hidden"> slide</span></button>' +
      '<span class="viewer-count" aria-live="polite"></span><button class="btn" type="button" data-vnext>Next<span class="visually-hidden"> slide</span></button></div></div>';
    document.body.appendChild(dlg);
    var big = dlg.querySelector('img');
    var cap = dlg.querySelector('p');
    var nav = dlg.querySelector('.viewer-nav');
    var vcount = dlg.querySelector('.viewer-count');
    var opener = null;
    var deck = null;
    var showImage = function (a) {
      opener = a;
      var img = a.querySelector('img');
      var fc = a.closest('figure') && a.closest('figure').querySelector('figcaption');
      big.src = a.getAttribute('href');
      big.alt = img ? img.alt : '';
      cap.textContent = fc ? fc.textContent : '';
      if (deck) { vcount.textContent = 'Slide ' + (deck.slideIndex() + 1) + ' of ' + deck.slideTotal; }
    };
    var step = function (by) {
      if (!deck) { return; }
      deck.slideGo(deck.slideIndex() + by);
      var a = deck.querySelector('.slide:not([hidden]) a');
      if (a) { showImage(a); }
    };
    dlg.querySelector('.viewer-close').addEventListener('click', function () { dlg.close(); });
    dlg.querySelector('[data-vprev]').addEventListener('click', function () { step(-1); });
    dlg.querySelector('[data-vnext]').addEventListener('click', function () { step(1); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) { dlg.close(); } });
    dlg.addEventListener('close', function () { if (opener) { opener.focus(); } });
    shots.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var d = a.closest('.slideshow');
        deck = d && d.slideGo ? d : null;
        nav.hidden = !deck;
        showImage(a);
        dlg.showModal();
      });
    });
  }

  // Slideshow: one slide at a time, moved with the Previous and Next buttons or the arrow keys.
  // It loops at either end. Without JavaScript every slide shows and the buttons stay hidden.
  document.querySelectorAll('.slideshow').forEach(function (show) {
    var slides = show.querySelectorAll('.slide');
    var controls = show.querySelector('.slideshow-controls');
    var count = show.querySelector('.slideshow-count');
    if (slides.length < 2 || !controls) { return; }
    var current = 0;
    var go = function (i) {
      current = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) { s.hidden = n !== current; });
      if (count) { count.textContent = 'Slide ' + (current + 1) + ' of ' + slides.length; }
    };
    show.querySelector('[data-prev]').addEventListener('click', function () { go(current - 1); });
    show.querySelector('[data-next]').addEventListener('click', function () { go(current + 1); });
    show.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
    });
    // Let the image viewer move through this slideshow too.
    show.slideGo = go;
    show.slideIndex = function () { return current; };
    show.slideTotal = slides.length;
    controls.hidden = false;
    go(0);
  });

  // Project slideshows: each tile on the Projects page opens the dialog inside it. The slides are in the page.
  // The Previous and Next buttons, the connectors and the slide count are worked out here from the number of slides.
  document.querySelectorAll('.tile').forEach(function (tile) {
    var deck = tile.querySelector('.deck');
    var openBtn = tile.querySelector('.tile-open');
    if (!deck || !openBtn || typeof deck.showModal !== 'function') { return; }
    var track = deck.querySelector('.deck-track');
    var slides = Array.prototype.slice.call(deck.querySelectorAll('.deck-slide'));
    var total = slides.length;
    var current = 0;
    var timer;
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    var label = tile.querySelector('.tile-count span');
    if (label) { label.textContent = total + (total === 1 ? ' slide' : ' slides'); }

    var chevron = function (d) {
      return '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    };
    var nav = document.createElement('div');
    nav.className = 'deck-nav';
    nav.hidden = total < 2;
    nav.innerHTML = '<button class="btn btn-quiet" type="button" aria-label="Previous slide">' + chevron('M10 3.5 5.5 8l4.5 4.5') + '<span>Previous</span></button>' +
      '<div class="deck-dots"></div>' +
      '<button class="btn btn-quiet" type="button" aria-label="Next slide"><span>Next</span>' + chevron('M6 3.5 10.5 8 6 12.5') + '</button>' +
      '<span class="visually-hidden" aria-live="polite"></span>';
    var said = nav.lastElementChild;
    var dots = slides.map(function (s, i) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'deck-dot';
      dot.setAttribute('aria-label', 'Slide ' + (i + 1) + ' of ' + total);
      dot.innerHTML = '<i></i>';
      dot.addEventListener('click', function () { go(i); });
      nav.children[1].appendChild(dot);
      return dot;
    });
    track.after(nav);

    var mark = function (i) {
      current = i;
      dots.forEach(function (dot, n) { dot.setAttribute('aria-current', n === i ? 'true' : 'false'); });
    };
    // While the first slide is growing, the track is open so that the picture isn't cut off. This puts it back.
    var grow = null;
    var settle = function () {
      grow = null;
      track.style.overflow = '';
      slides.forEach(function (s) { s.style.visibility = ''; s.style.overflow = ''; });
    };
    // A slide that is too tall for the window scrolls, so it has to be reachable with the keyboard.
    var fit = function () {
      slides.forEach(function (s) {
        if (deck.open && s.scrollHeight > s.clientHeight + 1) { s.tabIndex = 0; } else { s.removeAttribute('tabindex'); }
      });
    };
    window.addEventListener('resize', fit);
    var left = function (i) { return slides[i].offsetLeft - slides[0].offsetLeft; };
    // It loops at either end, like the other slideshows.
    var go = function (i) {
      if (grow) { grow.finish(); settle(); }
      mark((i + total) % total);
      said.textContent = 'Slide ' + (current + 1) + ' of ' + total;
      slides[current].scrollTop = 0;
      track.scrollTo({ left: left(current), behavior: calm.matches ? 'auto' : 'smooth' });
    };
    nav.firstElementChild.addEventListener('click', function () { go(current - 1); });
    nav.children[2].addEventListener('click', function () { go(current + 1); });
    deck.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { slides[current].scrollBy({ top: e.key === 'ArrowUp' ? -60 : 60 }); e.preventDefault(); return; }
      if (total < 2) { return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
    });
    // After a swipe, light the connector of the slide it stopped on.
    track.addEventListener('scroll', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (!deck.open || grow || total < 2) { return; }
        var i = Math.round(track.scrollLeft / left(1));
        if (i !== current && slides[i]) { mark(i); }
      }, 120);
    }, { passive: true });

    openBtn.addEventListener('click', function () {
      var from = tile.querySelector('.tile-thumb').getBoundingClientRect();
      deck.querySelectorAll('.deck-slide img').forEach(function (img) { img.loading = 'eager'; });
      deck.showModal();
      said.textContent = '';
      mark(0);
      track.scrollLeft = 0;
      deck.scrollTop = 0;
      slides.forEach(function (s) { s.scrollTop = 0; });
      fit();
      // The first slide grows out of the thumbnail.
      var pic = slides[0] && slides[0].querySelector('img');
      if (!pic || calm.matches || !pic.animate) { return; }
      var to = pic.getBoundingClientRect();
      track.style.overflow = 'visible';
      slides[0].style.overflow = 'visible';
      slides.slice(1).forEach(function (s) { s.style.visibility = 'hidden'; });
      deck.animate([{ backgroundColor: 'rgba(15, 18, 19, 0)' }, { backgroundColor: 'rgb(15, 18, 19)' }], { duration: 260, easing: 'ease-out' });
      grow = pic.animate([
        { transformOrigin: '0 0', transform: 'translate(' + (from.left - to.left) + 'px, ' + (from.top - to.top) + 'px) scale(' + from.width / to.width + ', ' + from.height / to.height + ')' },
        { transformOrigin: '0 0', transform: 'none' }
      ], { duration: 340, easing: 'cubic-bezier(.2, .75, .2, 1)' });
      // The words fade in once the page behind has mostly gone, so the two are never read over each other.
      [deck.querySelector('.deck-head'), slides[0].querySelector('figcaption'), nav].forEach(function (el) {
        if (el) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, delay: 160, fill: 'backwards' }); }
      });
      grow.onfinish = grow.oncancel = settle;
    });
    deck.querySelector('.deck-close').addEventListener('click', function () { deck.close(); });
    deck.addEventListener('click', function (e) { if (e.target === deck) { deck.close(); } });
    deck.addEventListener('close', function () { settle(); openBtn.focus({ preventScroll: true }); });
  });

  // Experience menu: the button opens and closes it (CSS also opens it on mouse hover).
  // It closes on Escape, on a click outside it, and when keyboard focus leaves it.
  document.querySelectorAll('.nav-group').forEach(function (group) {
    var trig = group.querySelector('.nav-trigger');
    var setOpen = function (open) {
      group.classList.toggle('is-open', open);
      trig.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    trig.addEventListener('click', function () { setOpen(!group.classList.contains('is-open')); });
    document.addEventListener('click', function (e) { if (!group.contains(e.target)) { setOpen(false); } });
    group.addEventListener('focusout', function (e) { if (e.relatedTarget && !group.contains(e.relatedTarget)) { setOpen(false); } });
    group.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && group.classList.contains('is-open')) { setOpen(false); trig.focus(); }
    });
  });

  var year = document.getElementById('year');
  if (year) { year.textContent = new Date().getFullYear(); }
})();
