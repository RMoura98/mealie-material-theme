/* Tap-to-play for the "Vídeo original" note.
   TikTok's player sizes itself once, when it loads, and Mealie renders notes in a container
   that starts out tiny, so the video ended up drawn small in a corner of a big black frame.
   Each embedded player is replaced by the recipe photo with a play button; tapping it loads
   the player at its final size (with autoplay). Bonus: recipe pages no longer load TikTok,
   or its cookie prompt, until someone actually wants the video. */
(function () {
  var SELECTOR = '.v-main iframe[src*="tiktok.com/player"], .v-main iframe[src*="youtube"], ' +
                 '.v-main iframe[src*="instagram.com"]';
  var PLAY = '<span class="ody-video__play"><svg viewBox="0 0 24 24" aria-hidden="true">' +
             '<path d="M8 5v14l11-7z"/></svg></span><span class="ody-video__label"></span>';

  function poster() {
    var img = document.querySelector('.v-main .d-flex.justify-end.flex-wrap.align-stretch > .v-img img');
    return img && (img.currentSrc || img.src) || '';
  }

  function tick() {
    var pic = poster();
    document.querySelectorAll(SELECTOR).forEach(function (frame) {
      if (frame.dataset.odySrc) return;
      var src = frame.getAttribute('src');
      frame.dataset.odySrc = src;
      frame.setAttribute('src', 'about:blank');
      frame.style.display = 'none';

      var tall = !/youtube/.test(src) || frame.getAttribute('height') === '600';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ody-video' + (tall ? ' ody-video--tall' : '');
      btn.setAttribute('aria-label', odyT('Ver vídeo original', 'Watch the original video'));
      btn.innerHTML = PLAY;
      btn.querySelector('.ody-video__label').textContent = odyT('Ver vídeo original', 'Watch the original video');
      btn.addEventListener('click', function () {
        var s = frame.dataset.odySrc;
        frame.style.display = '';
        btn.remove();
        // Load only once the frame has its real size, so the player lays itself out to fit.
        requestAnimationFrame(function () {
          frame.setAttribute('src', s + (s.indexOf('?') === -1 ? '?' : '&') + 'autoplay=1');
        });
      });
      frame.parentNode.insertBefore(btn, frame);
    });
    // The header photo may load after the note: fill in posters that are still blank.
    if (pic) document.querySelectorAll('.ody-video:not([data-poster])').forEach(function (b) {
      b.style.backgroundImage = 'url("' + pic.replace(/"/g, '%22') + '")';
      b.setAttribute('data-poster', '1');
    });
  }

  setInterval(tick, 500);
})();
