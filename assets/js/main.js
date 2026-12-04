(() => {
  'use strict';

  const config = window.PORTFOLIO_CONFIG || {};
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopNavigation = window.matchMedia('(min-width: 901px)');
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#navegacion');
  const header = document.querySelector('.site-header');
  let menuAnimation = null;

  const cancelMenuAnimation = () => {
    menuAnimation?.cancel();
    menuAnimation = null;
  };
  const closeMenu = ({ immediate = false } = {}) => {
    const wasOpen = nav.classList.contains('is-open');
    cancelMenuAnimation();
    menu.setAttribute('aria-expanded', 'false');
    nav.inert = !desktopNavigation.matches;
    if (desktopNavigation.matches) nav.removeAttribute('aria-hidden');
    else nav.setAttribute('aria-hidden', 'true');
    if (wasOpen && !immediate && !desktopNavigation.matches && !reducedMotion.matches && typeof nav.animate === 'function') {
      const animation = nav.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 160, easing: 'ease-out' });
      menuAnimation = animation;
      animation.finished.then(() => {
        if (menuAnimation !== animation) return;
        nav.classList.remove('is-open');
        menuAnimation = null;
      }).catch(() => { /* Una nueva interacción puede cancelar el cierre. */ });
    } else nav.classList.remove('is-open');
  };
  const openMenu = () => {
    cancelMenuAnimation();
    menu.setAttribute('aria-expanded', 'true');
    nav.inert = false;
    nav.removeAttribute('aria-hidden');
    nav.classList.add('is-open');
    if (!reducedMotion.matches && typeof nav.animate === 'function') {
      const animation = nav.animate([{ opacity: .6, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' });
      menuAnimation = animation;
      animation.finished.then(() => { if (menuAnimation === animation) menuAnimation = null; }).catch(() => {});
    }
  };

  menu.hidden = false;
  document.documentElement.classList.add('js');
  closeMenu({ immediate: true });
  [...nav.querySelectorAll('a')].forEach((link, index) => link.style.setProperty('--entry-order', String(index)));
  menu.addEventListener('click', () => {
    if (menu.getAttribute('aria-expanded') === 'true') closeMenu();
    else openMenu();
  });
  nav.addEventListener('click', (event) => {
    // La navegación por anclas conserva su desplazamiento nativo y su destino actual.
    if (event.target.closest('a')) closeMenu({ immediate: true });
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.header-inner')) closeMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });
  desktopNavigation.addEventListener('change', () => closeMenu({ immediate: true }));
  const navigationLinks = [...nav.querySelectorAll('a[href^="#"]')];
  const navigationSections = [...document.querySelectorAll('main section[id]')];
  let activeSectionId = null;
  let pendingSectionId = null;
  let headerFrame = 0;

  const setActiveSection = (id) => {
    if (id === activeSectionId) return;
    activeSectionId = id;
    navigationLinks.forEach((link) => {
      if (link.hash === `#${id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };
  const visibleSectionId = () => {
    const documentHeight = document.documentElement.scrollHeight;
    if (scrollY > 0 && scrollY + innerHeight >= documentHeight - 2) return navigationSections.at(-1).id;
    const headerBottom = header.getBoundingClientRect().bottom;
    const readingLine = headerBottom + Math.min(160, Math.max(32, (innerHeight - headerBottom) * .2));
    let current = navigationSections[0].id;
    for (const section of navigationSections) {
      if (section.getBoundingClientRect().top > readingLine + 1) break;
      current = section.id;
    }
    return current;
  };
  const updateHeader = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 16);
    const visible = visibleSectionId();
    // Conservar el destino durante el recorrido suave, sin activar secciones intermedias.
    if (pendingSectionId === visible) pendingSectionId = null;
    setActiveSection(pendingSectionId || visible);
    headerFrame = 0;
  };
  const scheduleHeaderUpdate = () => {
    if (!headerFrame) headerFrame = requestAnimationFrame(updateHeader);
  };
  const cancelNavigationIntent = () => { pendingSectionId = null; };
  window.addEventListener('scroll', scheduleHeaderUpdate, { passive: true });
  window.addEventListener('resize', () => { cancelNavigationIntent(); scheduleHeaderUpdate(); });
  window.addEventListener('load', scheduleHeaderUpdate);
  window.addEventListener('hashchange', () => {
    const target = document.getElementById(location.hash.slice(1));
    const section = target?.closest('main section[id]');
    if (pendingSectionId && section?.id !== pendingSectionId) cancelNavigationIntent();
    scheduleHeaderUpdate();
  });
  ['wheel', 'touchstart', 'pointerdown'].forEach((type) => window.addEventListener(type, cancelNavigationIntent, { passive: true }));
  window.addEventListener('keydown', (event) => {
    if (!event.defaultPrevented && ['PageDown','PageUp','Home','End','ArrowDown','ArrowUp',' ','Tab','Escape'].includes(event.key)) cancelNavigationIntent();
  });
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.origin !== location.origin || link.pathname !== location.pathname || !link.hash) return;
    const target = document.getElementById(link.hash.slice(1));
    const section = target?.closest('main section[id]');
    if (!section) return;
    pendingSectionId = section.id;
    setActiveSection(section.id);
    scheduleHeaderUpdate();
    // El navegador conserva íntegramente el ancla, el foco y el desplazamiento nativo.
  });
  updateHeader();

  const safeHttpsUrl = (value) => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' ? url.href : null;
    } catch { return null; }
  };

  const setContact = (field, href, label) => {
    const target = document.querySelector(`[data-contact="${field}"]`);
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    link.dataset.contact = field;
    if (href.startsWith('https:')) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const hint = document.createElement('span');
      hint.className = 'sr-only';
      hint.textContent = ' (abre en otra pestaña)';
      link.append(hint);
    }
    target.replaceWith(link);
  };

  if (typeof config.email === 'string' && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(config.email)) {
    const emailHref = `mailto:${config.email}`;
    setContact('email', emailHref, config.email);
    document.querySelectorAll('[data-contact-action]').forEach((link) => { link.href = emailHref; });
  }
  const github = safeHttpsUrl(config.github);
  if (github) {
    setContact('github', github, new URL(github).pathname.replace(/^\//, '').replace(/\/$/, ''));
    document.querySelectorAll('.github-link').forEach((link) => { link.href = github; });
  }
  const linkedin = safeHttpsUrl(config.linkedin);
  if (linkedin) setContact('linkedin', linkedin, 'Ver perfil en LinkedIn');

  // La preparación comprueba el PDF real. HTTP y file:// conservan la misma descarga local.
  if (typeof config.cv === 'string' && /^assets\/docs\/[a-zA-Z0-9_-]+\.pdf$/.test(config.cv)) {
    const enableCv = () => {
      document.querySelectorAll('[data-cv-download]').forEach((link) => {
        link.href = config.cv;
        link.hidden = false;
      });
      document.querySelectorAll('.cv-pending').forEach((element) => { element.hidden = true; });
      document.querySelector('[data-cv-description]').textContent = 'Conoce mi perfil y formación en formato PDF.';
      document.querySelector('#cv-status').textContent = 'Currículum disponible para descargar en PDF.';
    };
    // El flag solo se emite al preparar una salida con un PDF válido.
    if (config.cvVerified === true) enableCv();
    else if (location.protocol !== 'file:') {
      fetch(config.cv).then(async (response) => {
        if (!response.ok) return;
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (String.fromCharCode(...bytes.subarray(0, 5)) === '%PDF-') enableCv();
      }).catch(() => { /* El espacio de CV permanece pendiente. */ });
    }
  }

  // El índice explícito conserva el orden natural y permite recorrer enlaces también en WebKit.
  document.querySelectorAll('a[href],a[data-cv-download]').forEach((link) => { link.tabIndex = 0; });

  const dialog = document.querySelector('.image-dialog');
  const dialogImage = dialog.querySelector('img');
  const imageArea = dialog.querySelector('.dialog-image-area');
  const size = dialog.querySelector('.dialog-size');
  const help = dialog.querySelector('.dialog-image-help');
  let imageOpener = null;
  let captureHelp = 'Captura real del sistema.';
  const resetSize = () => {
    dialog.classList.remove('is-zoomed');
    size.setAttribute('aria-pressed', 'false');
    size.textContent = 'Tamaño real';
    help.textContent = captureHelp;
    imageArea.scrollTo(0, 0);
  };
  const openImage = (gallery, slide, trigger) => {
    const source = slide.querySelector('img');
    dialogImage.src = source.getAttribute('src');
    dialogImage.alt = source.alt;
    dialogImage.width = Number(source.getAttribute('width'));
    dialogImage.height = Number(source.getAttribute('height'));
    document.querySelector('#image-dialog-title').textContent = `${gallery.dataset.project} · ${slide.dataset.title}`;
    imageOpener = trigger;
    captureHelp = gallery.dataset.project === 'SIGE' ? 'Captura real del sistema.' : 'Captura del proyecto.';
    resetSize();
    dialog.showModal();
  };
  size.addEventListener('click', () => {
    const fullSize = dialog.classList.toggle('is-zoomed');
    size.setAttribute('aria-pressed', String(fullSize));
    size.textContent = fullSize ? 'Ajustar imagen' : 'Tamaño real';
    help.textContent = fullSize ? 'Desplaza la captura para leerla a tamaño real.' : captureHelp;
    imageArea.scrollTo(0, 0);
  });
  document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    resetSize();
    imageOpener?.focus({ preventScroll: true });
  });

  // Cada galería conserva su selección, controles, progreso y arrastre de forma independiente.
  const initializeGallery = (gallery) => {
    const viewport = gallery.querySelector('.gallery-viewport');
    const slides = [...viewport.querySelectorAll('.gallery-slide')];
    if (!slides.length) return;
    const previous = gallery.querySelector('.gallery-previous');
    const next = gallery.querySelector('.gallery-next');
    const position = gallery.querySelector('.gallery-position');
    const numberGroup = gallery.querySelector('.gallery-numbers');
    const progress = gallery.querySelector('.gallery-progress');
    const currentTitle = gallery.querySelector('.gallery-current-title');
    const numbers = slides.map((slide, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'gallery-number';
      button.textContent = String(index + 1).padStart(2, '0');
      button.setAttribute('aria-label', `Ver captura ${index + 1}: ${slide.dataset.title}`);
      button.setAttribute('aria-controls', viewport.id);
      button.addEventListener('click', () => goToSlide(index));
      numberGroup.append(button);
      return button;
    });
    numberGroup.hidden = false;
    progress.hidden = false;
    let activeSlide = 0;
    let scrollFrame = 0;

    const updateGallery = () => {
      // Durante una captura completa o un cambio de orientación el ancho puede ser cero un instante.
      if (!viewport.clientWidth) return;
      const index = Math.max(0, Math.min(slides.length - 1, Math.round(viewport.scrollLeft / viewport.clientWidth)));
      if (index !== activeSlide) {
        activeSlide = index;
        position.textContent = `${index + 1} de ${slides.length}`;
      }
      currentTitle.textContent = slides[index].dataset.title;
      progress.style.setProperty('--gallery-progress', String((index + 1) / slides.length));
      progress.setAttribute('aria-valuenow', String(index + 1));
      progress.setAttribute('aria-valuetext', `${index + 1} de ${slides.length}`);
      previous.disabled = index === 0;
      next.disabled = index === slides.length - 1;
      slides.forEach((slide, slideIndex) => {
        slide.toggleAttribute('data-active', slideIndex === index);
        if (slideIndex === index) numbers[slideIndex].setAttribute('aria-current', 'true');
        else numbers[slideIndex].removeAttribute('aria-current');
      });
    };
    const goToSlide = (index, instant = false) => {
      if (!viewport.clientWidth) return;
      const boundedIndex = Math.max(0, Math.min(slides.length - 1, index));
      viewport.scrollTo({ left: viewport.clientWidth * boundedIndex, behavior: instant || reducedMotion.matches ? 'instant' : 'smooth' });
      if (instant || reducedMotion.matches) updateGallery();
    };
    previous.addEventListener('click', () => goToSlide(activeSlide - 1));
    next.addEventListener('click', () => goToSlide(activeSlide + 1));
    viewport.addEventListener('scroll', () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; updateGallery(); });
    }, { passive: true });
    viewport.addEventListener('keydown', (event) => {
      const destinations = { ArrowLeft: activeSlide - 1, ArrowRight: activeSlide + 1, Home: 0, End: slides.length - 1 };
      if (Object.hasOwn(destinations, event.key)) {
        event.preventDefault();
        goToSlide(destinations[event.key]);
      }
    });

    // El tacto y el touchpad usan el scroll nativo; solo el ratón añade arrastre.
    let drag = null;
    viewport.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      drag = { x: event.clientX, left: viewport.scrollLeft, moved: false };
      viewport.setPointerCapture(event.pointerId);
    });
    viewport.addEventListener('pointermove', (event) => {
      if (!drag) return;
      const delta = event.clientX - drag.x;
      if (!drag.moved && Math.abs(delta) < 6) return;
      drag.moved = true;
      viewport.classList.add('is-dragging');
      viewport.scrollLeft = drag.left - delta;
      event.preventDefault();
    });
    const finishDrag = (event) => {
      if (!drag) return;
      const moved = drag.moved;
      const index = Math.round(viewport.scrollLeft / viewport.clientWidth);
      drag = null;
      // Fijar el destino antes de restaurar snap: Firefox puede reajustar scrollLeft al activarlo.
      if (moved) viewport.scrollTo({ left: index * viewport.clientWidth, behavior: 'instant' });
      viewport.classList.remove('is-dragging');
      if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
      if (moved) goToSlide(index, true);
    };
    viewport.addEventListener('pointerup', finishDrag);
    viewport.addEventListener('pointercancel', finishDrag);
    let resizeFrame = 0;
    window.addEventListener('resize', () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => goToSlide(activeSlide, true));
    });
    gallery.querySelector('.gallery-controls').hidden = false;
    updateGallery();
    const zoom = gallery.querySelector('.image-zoom');
    if (typeof dialog.showModal === 'function') {
      zoom.hidden = false;
      zoom.addEventListener('click', () => openImage(gallery, slides[activeSlide], zoom));
    }
  };
  document.querySelectorAll('.project-gallery').forEach(initializeGallery);

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        if (!reducedMotion.matches) entry.target.classList.add(entry.target.matches('.gallery-slide img') ? 'motion-image-entered' : 'motion-entered');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: .12, rootMargin: '0px 0px -24px 0px' });
    const reveal = (element, delay = 0) => {
      element.style.setProperty('--motion-delay', `${delay}ms`);
      revealObserver.observe(element);
    };
    document.querySelectorAll('.section-heading,.cv-banner,.hero-footnote,.additional-projects-label').forEach((element) => reveal(element));
    document.querySelectorAll('.about-grid,.project-overview,.contact-heading,.education-grid').forEach((group) => {
      [...group.children].forEach((element, index) => reveal(element, index * 90));
    });
    document.querySelectorAll('.skills-grid,.contact-grid').forEach((group) => {
      [...group.children].forEach((element, index) => reveal(element, index * 75));
    });
    document.querySelectorAll('.gallery-slide img').forEach((element) => reveal(element));

  }
  const finishEntrance = () => document.documentElement.classList.add('entrance-complete');
  if (reducedMotion.matches) finishEntrance();
  document.querySelector('.hero-secondary').addEventListener('animationend', (event) => {
    if (event.target.matches('.hero-secondary') && event.animationName === 'content-arrival') finishEntrance();
  }, { once: true });
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    finishEntrance();
    cancelMenuAnimation();
    if (menu.getAttribute('aria-expanded') !== 'true') nav.classList.remove('is-open');
    document.querySelectorAll('.motion-entered,.motion-image-entered').forEach((element) => element.classList.remove('motion-entered', 'motion-image-entered'));
  });
})();
