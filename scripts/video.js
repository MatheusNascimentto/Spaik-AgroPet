export function initVideo(mobile) {
  const video = document.querySelector('[data-hero] video');
  if (!video) return () => {};

  const button = document.querySelector('.play-toggle');
  let reduced = false;
  let visible = !('IntersectionObserver' in window);
  let preference = 'auto';
  let hasError = false;

  const updateButton = (playing) => {
    button.dataset.playing = String(playing);
    button.setAttribute('aria-label', playing ? 'Pausar vídeo de abertura' : 'Reproduzir vídeo de abertura');
  };

  const currentSource = () => mobile.matches ? video.dataset.mobile : video.dataset.desktop;

  function refreshPlayback() {
    const allowsAutoplay = !reduced && !navigator.connection?.saveData;
    const shouldPlay = visible && !document.hidden && !hasError &&
      (preference === 'play' || (preference === 'auto' && allowsAutoplay));

    if (!shouldPlay) {
      video.pause();
      if (reduced) video.classList.remove('has-started');
      updateButton(false);
      return;
    }

    if (video.getAttribute('src') !== currentSource()) video.src = currentSource();
    video.play().catch(() => updateButton(!video.paused));
  }

  button.addEventListener('click', () => {
    preference = video.paused ? 'play' : 'pause';
    refreshPlayback();
  });
  video.addEventListener('playing', () => {
    video.classList.add('has-started');
    updateButton(true);
  });
  video.addEventListener('pause', () => updateButton(false));
  video.addEventListener('error', () => {
    hasError = true;
    video.classList.remove('has-started');
    button.hidden = true;
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refreshPlayback();
    }, {threshold: .15}).observe(video.parentElement);
  }
  document.addEventListener('visibilitychange', refreshPlayback);
  mobile.addEventListener('change', () => {
    video.pause();
    video.classList.remove('has-started');
    hasError = false;
    button.hidden = false;
    refreshPlayback();
  });

  button.hidden = false;
  return (reduction) => {
    if (reduction && !reduced) preference = 'auto';
    reduced = reduction;
    refreshPlayback();
  };
}
