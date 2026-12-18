(() => {
  'use strict';

  const DATA_URL = './data/courses.json';
  const state = {
    courses: [],
    filters: { level: 'all', track: 'all', subject: 'all', type: 'all' },
    query: '',
    sort: 'featured'
  };

  const elements = {
    grid: document.getElementById('courseGrid'),
    results: document.getElementById('resultsCount'),
    empty: document.getElementById('emptyState'),
    loading: document.getElementById('loadingState'),
    search: document.getElementById('searchInput'),
    sort: document.getElementById('sortSelect'),
    reset: document.getElementById('resetFilters'),
    emptyReset: document.getElementById('emptyReset'),
    trackRow: document.getElementById('trackFilterRow'),
    dialog: document.getElementById('courseDialog'),
    dialogClose: document.getElementById('dialogClose'),
    dialogCover: document.getElementById('dialogCover'),
    dialogMeta: document.getElementById('dialogMeta'),
    dialogTitle: document.getElementById('dialogTitle'),
    dialogDescription: document.getElementById('dialogDescription'),
    dialogTopics: document.getElementById('dialogTopics'),
    dialogSpecs: document.getElementById('dialogSpecs'),
    dialogPrice: document.getElementById('dialogPrice'),
    menuToggle: document.getElementById('menuToggle'),
    nav: document.querySelector('.main-nav')
  };

  const money = new Intl.NumberFormat('fa-IR');
  const levelNames = { first: 'دوره اول', second: 'دوره دوم', university: 'دانشگاهی' };
  const typeNames = { course: 'دوره آموزشی', notes: 'جزوه', exam: 'نمونه سؤال', package: 'پکیج' };
  const trackNames = { general: 'عمومی', humanities: 'علوم انسانی', experimental: 'علوم تجربی', mathematics: 'ریاضی و فیزیک', university: 'دانشگاهی' };
  const subjectNames = { math: 'ریاضی', statistics: 'آمار و احتمال' };

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function formatPrice(price) {
    if (price === null || price === undefined || price === '') return 'برای اطلاع از قیمت تماس بگیرید';
    const numeric = Number(price);
    if (!Number.isFinite(numeric) || numeric <= 0) return 'برای اطلاع از قیمت تماس بگیرید';
    return `${money.format(numeric)} تومان`;
  }

  function getVisibleCourses() {
    let result = state.courses.filter((course) => course.published !== false);
    const { level, track, subject, type } = state.filters;

    if (level !== 'all') result = result.filter((course) => course.level === level);
    if (track !== 'all') result = result.filter((course) => course.track === track);
    if (subject !== 'all') result = result.filter((course) => course.subject === subject);
    if (type !== 'all') result = result.filter((course) => course.type === type);

    if (state.query.trim()) {
      const query = state.query.trim().toLocaleLowerCase('fa-IR');
      result = result.filter((course) => {
        const searchable = [
          course.title, course.description, course.grade, course.levelLabel,
          course.trackLabel, course.subjectLabel, course.typeLabel,
          ...(Array.isArray(course.topics) ? course.topics : [])
        ].join(' ').toLocaleLowerCase('fa-IR');
        return searchable.includes(query);
      });
    }

    result.sort((a, b) => {
      if (state.sort === 'newest') return Date.parse(b.updatedAt || b.createdAt || 0) - Date.parse(a.updatedAt || a.createdAt || 0);
      if (state.sort === 'price-asc') return Number(a.price || Number.MAX_SAFE_INTEGER) - Number(b.price || Number.MAX_SAFE_INTEGER);
      if (state.sort === 'price-desc') return Number(b.price || 0) - Number(a.price || 0);
      if (state.sort === 'title') return String(a.title).localeCompare(String(b.title), 'fa');
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || String(a.title).localeCompare(String(b.title), 'fa');
    });

    return result;
  }

  function createCard(course) {
    const title = escapeHtml(course.title);
    const description = escapeHtml(course.description);
    const cover = ['sage', 'sand', 'rose', 'blue', 'olive', 'ink'].includes(course.cover) ? course.cover : 'sage';
    const coverKicker = escapeHtml(course.coverKicker || `${course.grade || ''} · ${course.subjectLabel || ''}`);
    const coverTitle = escapeHtml(course.coverTitle || course.title).replace(/\n/g, '<br>');
    const coverNumber = escapeHtml(course.coverNumber || 'KM');
    const badge = course.badge ? `<span class="meta-pill accent">${escapeHtml(course.badge)}</span>` : '';

    return `
      <article class="course-card" tabindex="0" role="button" data-course-id="${escapeHtml(course.id)}" aria-label="مشاهده جزئیات ${title}">
        <div class="course-cover cover-${cover}">
          <div class="cover-top"><span>KHAYYAM MATH</span><span>${escapeHtml(course.levelLabel || levelNames[course.level] || '')}</span></div>
          <div class="cover-symbol" aria-hidden="true"></div>
          <div class="cover-bottom"><small>${coverKicker}</small><strong>${coverTitle}</strong></div>
          <span class="cover-number" aria-hidden="true">${coverNumber}</span>
        </div>
        <div class="card-body">
          <div class="card-meta">
            <span class="meta-pill">${escapeHtml(course.grade || levelNames[course.level] || '')}</span>
            <span class="meta-pill">${escapeHtml(course.subjectLabel || subjectNames[course.subject] || '')}</span>
            <span class="meta-pill">${escapeHtml(course.typeLabel || typeNames[course.type] || '')}</span>
            ${badge}
          </div>
          <h3 class="card-title">${title}</h3>
          <p class="card-description">${description}</p>
          <div class="card-footer">
            <span class="card-price"><small>هزینه / وضعیت ارائه</small><strong>${escapeHtml(formatPrice(course.price))}</strong></span>
            <span class="card-open">جزئیات دوره <span aria-hidden="true">←</span></span>
          </div>
        </div>
      </article>`;
  }

  function render() {
    const courses = getVisibleCourses();
    elements.grid.innerHTML = courses.map(createCard).join('');
    elements.loading.hidden = true;
    elements.empty.hidden = courses.length > 0;
    elements.grid.hidden = courses.length === 0;
    elements.results.innerHTML = `نمایش <strong>${money.format(courses.length)}</strong> مورد از <strong>${money.format(state.courses.filter((item) => item.published !== false).length)}</strong> محصول`;
    elements.trackRow.classList.toggle('is-hidden', state.filters.level !== 'all' && state.filters.level !== 'second');
  }

  function setFilter(name, value) {
    state.filters[name] = value;
    document.querySelectorAll(`[data-filter="${name}"]`).forEach((button) => {
      const active = button.dataset.value === value;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (name === 'level' && value !== 'second') {
      state.filters.track = 'all';
      document.querySelectorAll('[data-filter="track"]').forEach((button) => {
        const active = button.dataset.value === 'all';
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
    }
    render();
  }

  function resetFilters() {
    state.filters = { level: 'all', track: 'all', subject: 'all', type: 'all' };
    state.query = '';
    state.sort = 'featured';
    elements.search.value = '';
    elements.sort.value = 'featured';
    Object.entries(state.filters).forEach(([name, value]) => {
      document.querySelectorAll(`[data-filter="${name}"]`).forEach((button) => {
        const active = button.dataset.value === value;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
    });
    render();
  }

  function openCourse(courseId) {
    const course = state.courses.find((item) => item.id === courseId);
    if (!course) return;

    const cover = ['sage', 'sand', 'rose', 'blue', 'olive', 'ink'].includes(course.cover) ? course.cover : 'sage';
    elements.dialogCover.className = `dialog-cover cover-${cover}`;
    elements.dialogCover.innerHTML = `<span class="dialog-cover-title">${escapeHtml(course.coverTitle || course.title).replace(/\n/g, '<br>')}</span>`;
    elements.dialogMeta.innerHTML = [
      course.levelLabel || levelNames[course.level], course.trackLabel || trackNames[course.track],
      course.subjectLabel || subjectNames[course.subject], course.typeLabel || typeNames[course.type]
    ].filter(Boolean).map((text) => `<span class="meta-pill">${escapeHtml(text)}</span>`).join('');
    elements.dialogTitle.textContent = course.title;
    elements.dialogDescription.textContent = course.description || '';
    const topics = Array.isArray(course.topics) ? course.topics : [];
    elements.dialogTopics.innerHTML = topics.length
      ? topics.map((topic) => `<li>${escapeHtml(topic)}</li>`).join('')
      : '<li>اطلاعات سرفصل‌ها به‌زودی تکمیل می‌شود.</li>';

    const specs = [
      ['مقطع', course.grade || course.levelLabel || levelNames[course.level]],
      ['رشته', course.trackLabel || trackNames[course.track]],
      ['موضوع', course.subjectLabel || subjectNames[course.subject]],
      ['قالب ارائه', course.format || 'اطلاعات تکمیلی اعلام می‌شود'],
      ['مخاطب', course.audience || 'دانش‌آموزان و دانشجویان']
    ].filter((item) => item[1]);
    elements.dialogSpecs.innerHTML = specs.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('');
    elements.dialogPrice.textContent = formatPrice(course.price);

    if (typeof elements.dialog.showModal === 'function') elements.dialog.showModal();
    else elements.dialog.setAttribute('open', '');
  }

  function bindEvents() {
    document.querySelectorAll('[data-filter]').forEach((button) => {
      button.addEventListener('click', () => setFilter(button.dataset.filter, button.dataset.value));
    });

    elements.search.addEventListener('input', (event) => {
      state.query = event.target.value;
      render();
    });
    elements.sort.addEventListener('change', (event) => {
      state.sort = event.target.value;
      render();
    });
    elements.reset.addEventListener('click', resetFilters);
    elements.emptyReset.addEventListener('click', resetFilters);

    elements.grid.addEventListener('click', (event) => {
      const card = event.target.closest('[data-course-id]');
      if (card) openCourse(card.dataset.courseId);
    });
    elements.grid.addEventListener('keydown', (event) => {
      const card = event.target.closest('[data-course-id]');
      if (card && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        openCourse(card.dataset.courseId);
      }
    });

    elements.dialogClose.addEventListener('click', () => elements.dialog.close());
    elements.dialog.addEventListener('click', (event) => {
      if (event.target === elements.dialog) elements.dialog.close();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        event.preventDefault();
        elements.search.focus();
      }
    });

    document.querySelectorAll('[data-jump-level]').forEach((link) => {
      link.addEventListener('click', () => setFilter('level', link.dataset.jumpLevel));
    });

    elements.menuToggle.addEventListener('click', () => {
      const expanded = elements.menuToggle.getAttribute('aria-expanded') === 'true';
      elements.menuToggle.setAttribute('aria-expanded', String(!expanded));
      elements.nav.classList.toggle('is-open', !expanded);
    });
    elements.nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
      elements.menuToggle.setAttribute('aria-expanded', 'false');
      elements.nav.classList.remove('is-open');
    }));
  }

  async function init() {
    bindEvents();
    try {
      const response = await fetch(DATA_URL, { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error('ساختار فایل دوره‌ها معتبر نیست.');
      state.courses = data;
      render();
    } catch (error) {
      elements.loading.textContent = 'دریافت اطلاعات دوره‌ها ناموفق بود. مطمئن شو سایت را با یک سرور محلی اجرا کرده‌ای و فایل data/courses.json در مسیر درست قرار دارد.';
      elements.results.textContent = 'خطا در بارگذاری اطلاعات';
      console.error('Khayyam Math catalog error:', error);
    }
  }

  init();
})();
