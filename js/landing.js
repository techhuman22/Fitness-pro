// landing.js — reveal on scroll, smooth anchor scrolling, preload images
document.addEventListener('DOMContentLoaded', () => {
  const revealTargets = document.querySelectorAll('.hero-inner, .feature-inner, .final-inner, .break-caption');
  const imagesToPreload = [
    'https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=1600&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?q=80&w=1600&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1508609349937-5ec4ae374ebf?q=80&w=1600&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1517964103659-94be3f7f3a8e?q=80&w=1600&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1571019613914-85f342c1b3f9?q=80&w=1600&auto=format&fit=crop'
  ];

  // Preload images
  imagesToPreload.forEach(src => { const i = new Image(); i.src = src; });

  // Smooth anchor behavior
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // IntersectionObserver for reveal
  const obsOptions = { root: null, rootMargin: '0px', threshold: 0.12 };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) en.target.classList.add('visible');
    });
  }, obsOptions);

  revealTargets.forEach(t => observer.observe(t));

  // subtle parallax on hero image (affects background-position)
  const hero = document.getElementById('hero');
  function heroParallax() {
    const sc = window.scrollY;
    hero.style.backgroundPosition = `center ${-sc * 0.06}px`;
  }
  window.addEventListener('scroll', () => {
    window.requestAnimationFrame(heroParallax);
  });
});
