(function () {
  const overlay = document.createElement('div');
  overlay.id = 'popup-overlay';
  document.body.appendChild(overlay);
  const box = document.createElement('div');
  box.id = 'popup-box';
  overlay.appendChild(box);

  function openPopup(type, src) {
    box.innerHTML = '';
    box.dataset.type = type;

    if (type === 'image') {
      const img = document.createElement('img');
      img.src = src;
      img.id = 'popup-img';
      box.appendChild(img);

      const scales = [1, 2];
      let scaleIndex = 0;
      let translateX = 0;
      let translateY = 0;
      let dragging = false;

      function applyTransform() {
        img.style.transform =
          'scale(' + scales[scaleIndex] + ') translate(' + translateX + 'px, ' + translateY + 'px)';
      }

      img.addEventListener('click', function () {
        if (dragging) return;
        scaleIndex = (scaleIndex + 1) % scales.length;
        if (scaleIndex === 0) {
          translateX = 0;
          translateY = 0;
        }
        applyTransform();
      });

      img.addEventListener('mousedown', function (e) {
        if (scales[scaleIndex] === 1) return;
        dragging = false;
        const startX = e.clientX - translateX;
        const startY = e.clientY - translateY;

        function onMouseMove(e) {
          dragging = true;
          translateX = e.clientX - startX;
          translateY = e.clientY - startY;
          applyTransform();
        }

        function onMouseUp() {
          document.removeEventListener('mousemove', onMouseMove);
          document.removeEventListener('mouseup', onMouseUp);
          setTimeout(function () { dragging = false; }, 0);
        }

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
      });

      img.style.cursor = 'zoom-in';

    } else if (type === 'video') {
      const video = document.createElement('video');
      video.src = src;
      video.controls = true;
      video.autoplay = true;
      video.style.width = '100%';
      box.appendChild(video);
    }

    overlay.classList.add('active');
  }

  function closePopup() {
    overlay.classList.remove('active');
    box.innerHTML = '';
  }

  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closePopup();
  });

  document.addEventListener('click', function (e) {
    const trigger = e.target.closest('.popup-trigger');
    if (trigger) {
      e.preventDefault();
      openPopup(trigger.dataset.type, trigger.dataset.src);
    }
  });
})();
