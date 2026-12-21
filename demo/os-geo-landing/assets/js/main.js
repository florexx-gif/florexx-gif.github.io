/* ОСЬ — интерактив публичной версии кейса. Без зависимостей и без отправки данных. */

(() => {
  "use strict";

  const root = document.documentElement;
  root.classList.add("js");

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const motionBehavior = () => (reduceMotion.matches ? "auto" : "smooth");

  const SERVICE_LABELS = {
    geodesy: "Геодезия и топосъёмка",
    geology: "Геология и гидрогеология",
    laser: "Лазерное сканирование",
    ecology: "Экология и гидрология",
    cadastre: "Кадастр и границы",
    executive: "Исполнительная съёмка",
    bim: "Обмеры и BIM",
    networks: "Инженерные сети",
    monitoring: "Геотехнический мониторинг",
    complex: "Комплексные изыскания",
    other: "Другое / нужна помощь с ТЗ",
  };

  /* ---------- Шапка, скроллспай, кнопка «наверх» ---------- */

  const header = $(".site-header");
  const headerBar = header ? $(".headerbar", header) : null;
  const toTopButton = $("#to-top");
  const navLinks = $$(".nav a[href^='#']");
  const navHrefs = new Set(navLinks.map((link) => link.getAttribute("href")));
  const pageSections = $$("main section[id]");
  let scrollFrameRequested = false;

  function updateOnScroll() {
    scrollFrameRequested = false;
    const scrollY = window.scrollY || window.pageYOffset || 0;

    if (header) {
      const isPinned = headerBar ? headerBar.getBoundingClientRect().top <= 0.5 : scrollY > 0;
      header.classList.toggle("is-scrolled", isPinned);
    }

    if (toTopButton) {
      const shouldShow = scrollY > Math.max(640, window.innerHeight * 0.85);
      toTopButton.hidden = !shouldShow;
      toTopButton.classList.toggle("is-visible", shouldShow);
    }

    if (navLinks.length) {
      const line = scrollY + Math.min(window.innerHeight * 0.38, 300);
      let currentHref = "";
      let currentTop = -Infinity;

      pageSections.forEach((section) => {
        const top = section.getBoundingClientRect().top + scrollY;
        if (top <= line && top > currentTop) {
          currentTop = top;
          const sectionHref = `#${section.id}`;
          currentHref = navHrefs.has(sectionHref) ? sectionHref : "";
        }
      });

      navLinks.forEach((link) => {
        const isActive = link.getAttribute("href") === currentHref;
        link.classList.toggle("is-current", isActive);
        if (isActive) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }
  }

  function requestScrollUpdate() {
    if (scrollFrameRequested) {
      return;
    }
    scrollFrameRequested = true;
    window.requestAnimationFrame(updateOnScroll);
  }

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate);
  updateOnScroll();

  if (toTopButton) {
    let focusTopFrame = 0;
    toTopButton.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: motionBehavior() });
      window.cancelAnimationFrame(focusTopFrame);

      const focusHomeLogo = () => {
        if (window.scrollY > 1 || (header && header.classList.contains("is-scrolled"))) {
          focusTopFrame = window.requestAnimationFrame(focusHomeLogo);
          return;
        }
        const wideLayout = window.matchMedia("(min-width: 1201px)").matches;
        const homeLogo = wideLayout ? $(".topbar .logo") : $(".headerbar .logo");
        focusTopFrame = 0;
        if (homeLogo && getComputedStyle(homeLogo).display !== "none") {
          homeLogo.focus({ preventScroll: true });
        }
      };
      focusTopFrame = window.requestAnimationFrame(focusHomeLogo);
    });
  }

  /* ---------- Мобильное меню ---------- */

  const burger = $("#burger");
  const mobileMenu = $("#mobile-menu");
  const pageMain = $("#main");
  const pageFooter = $(".site-footer");
  const topbar = $(".topbar");
  const skipLink = $(".skip-link");
  const desktopQuery = window.matchMedia("(min-width: 1201px)");
  let menuIsOpen = false;

  function positionMobileMenu() {
    if (!header || !mobileMenu) {
      return;
    }
    const bottom = headerBar ? headerBar.getBoundingClientRect().bottom : header.getBoundingClientRect().bottom;
    mobileMenu.style.setProperty("--mobile-menu-top", `${Math.max(0, Math.round(bottom))}px`);
  }

  function setMenu(open, options = {}) {
    if (!burger || !mobileMenu) {
      return;
    }
    const { returnFocus = false } = options;
    menuIsOpen = Boolean(open);

    burger.setAttribute("aria-expanded", String(menuIsOpen));
    burger.setAttribute("aria-label", menuIsOpen ? "Закрыть меню" : "Открыть меню");
    if (menuIsOpen) {
      positionMobileMenu();
    }
    mobileMenu.classList.toggle("is-open", menuIsOpen);
    mobileMenu.toggleAttribute("inert", !menuIsOpen);
    mobileMenu.setAttribute("aria-hidden", String(!menuIsOpen));
    document.body.classList.toggle("menu-open", menuIsOpen);

    [pageMain, pageFooter, topbar, skipLink].forEach((element) => {
      if (element) {
        element.toggleAttribute("inert", menuIsOpen);
      }
    });

    if (!menuIsOpen && returnFocus) {
      burger.focus({ preventScroll: true });
    }
  }

  if (burger && mobileMenu) {
    burger.addEventListener("click", () => {
      setMenu(!menuIsOpen);
    });

    window.addEventListener("resize", () => {
      if (menuIsOpen) {
        positionMobileMenu();
      }
    });

    $$("a", mobileMenu).forEach((link) => {
      link.addEventListener("click", () => {
        setMenu(false);
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuIsOpen) {
        event.preventDefault();
        setMenu(false, { returnFocus: true });
      }
    });

    const handleDesktopChange = (event) => {
      if (event.matches && menuIsOpen) {
        setMenu(false);
      }
    };

    if (typeof desktopQuery.addEventListener === "function") {
      desktopQuery.addEventListener("change", handleDesktopChange);
    } else if (typeof desktopQuery.addListener === "function") {
      desktopQuery.addListener(handleDesktopChange);
    }
  }

  /* ---------- Появление блоков при скролле ---------- */

  const revealElements = $$("[data-reveal]");

  revealElements.forEach((element) => {
    const delay = Number(element.dataset.revealDelay || 0);
    if (delay > 0) {
      element.style.transitionDelay = `${delay}ms`;
    }
  });

  if (reduceMotion.matches || !("IntersectionObserver" in window)) {
    revealElements.forEach((element) => element.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px -5% 0px",
      }
    );

    revealElements.forEach((element) => revealObserver.observe(element));
  }

  /* ---------- Этапы работы: вкладки и стрелки ---------- */

  const stepTabs = $$(".step-tab");
  const stepPanels = $$(".step-panel");

  function activateStep(index, { focusPanel = false } = {}) {
    if (!stepTabs.length) {
      return;
    }
    const count = stepTabs.length;
    const normalizedIndex = ((index % count) + count) % count;

    stepTabs.forEach((tab, tabIndex) => {
      const selected = tabIndex === normalizedIndex;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      tab.classList.toggle("is-active", selected);

      const controlledId = tab.getAttribute("aria-controls");
      const panel = controlledId ? document.getElementById(controlledId) : null;
      if (panel) {
        panel.hidden = !selected;
      }
    });

    if (focusPanel) {
      const activeTab = stepTabs[normalizedIndex];
      const activePanelId = activeTab ? activeTab.getAttribute("aria-controls") : "";
      const activePanel = activePanelId ? document.getElementById(activePanelId) : null;
      if (activePanel) {
        activePanel.focus({ preventScroll: true });
      }
    }
  }

  if (stepTabs.length) {
    stepTabs.forEach((tab, index) => {
      tab.addEventListener("click", () => {
        activateStep(index);
      });

      tab.addEventListener("keydown", (event) => {
        let nextIndex = null;

        switch (event.key) {
          case "ArrowDown":
          case "ArrowRight":
            nextIndex = (index + 1) % stepTabs.length;
            break;
          case "ArrowUp":
          case "ArrowLeft":
            nextIndex = (index - 1 + stepTabs.length) % stepTabs.length;
            break;
          case "Home":
            nextIndex = 0;
            break;
          case "End":
            nextIndex = stepTabs.length - 1;
            break;
          default:
            break;
        }

        if (nextIndex !== null) {
          event.preventDefault();
          activateStep(nextIndex);
          stepTabs[nextIndex].focus({ preventScroll: true });
        }
      });
    });

    stepPanels.forEach((panel) => {
      const currentTab = stepTabs.find((tab) => tab.getAttribute("aria-controls") === panel.id);
      const currentIndex = currentTab ? stepTabs.indexOf(currentTab) : 0;

      const previousButton = $(".step-prev", panel);
      const nextButton = $(".step-next", panel);

      if (previousButton) {
        previousButton.addEventListener("click", () => {
          activateStep(currentIndex - 1, { focusPanel: true });
        });
      }

      if (nextButton) {
        nextButton.addEventListener("click", () => {
          activateStep(currentIndex + 1, { focusPanel: true });
        });
      }
    });
  }

  /* ---------- Фильтр проектов ---------- */

  const filterButtons = $$(".filter");
  const projectCards = $$(".project");
  const projectsStatus = $("#projects-status");

  function filterProjects(filterValue, animate = true) {
    let visibleCount = 0;

    projectCards.forEach((card) => {
      const matches = filterValue === "all" || card.dataset.category === filterValue;
      card.hidden = !matches;

      if (matches) {
        visibleCount += 1;
        card.classList.add("is-visible");
        if (animate) {
          card.classList.remove("reveal-pop");
          // Перезапуск короткой анимации для карточек, которые уже были в DOM.
          void card.offsetWidth;
          card.classList.add("reveal-pop");
        }
      }
    });

    if (projectsStatus) {
      projectsStatus.textContent = `Показано проектов: ${visibleCount}.`;
    }
  }

  if (filterButtons.length && projectCards.length) {
    filterButtons.forEach((button, index) => {
      button.addEventListener("click", () => {
        const filterValue = button.dataset.filter || "all";

        filterButtons.forEach((otherButton, otherIndex) => {
          const active = otherIndex === index;
          otherButton.classList.toggle("is-active", active);
          otherButton.setAttribute("aria-pressed", String(active));
        });

        filterProjects(filterValue);
      });
    });
  }

  /* ---------- Калькулятор ---------- */

  const calcForm = $("#calc-form");
  const calcArea = $("#calc-area");
  const calcAreaOutput = $("#calc-area-output");
  const calcUrgent = $("#calc-urgent");
  const calcTotal = $("#calc-total");
  const calcPartField = $("#calc-part-field");
  const calcPartProcessing = $("#calc-part-processing");
  const calcPartReport = $("#calc-part-report");

  const CALC_SERVICES = {
    geodesy: {
      label: SERVICE_LABELS.geodesy,
      leadService: "geodesy",
      base: 48000,
      perHectare: 8500,
      shares: { field: 0.46, processing: 0.36, report: 0.18 },
    },
    geology: {
      label: SERVICE_LABELS.geology,
      leadService: "geology",
      base: 72000,
      perHectare: 12000,
      shares: { field: 0.52, processing: 0.32, report: 0.16 },
    },
    laser: {
      label: SERVICE_LABELS.laser,
      leadService: "laser",
      base: 36000,
      perHectare: 6500,
      shares: { field: 0.38, processing: 0.46, report: 0.16 },
    },
  };

  const roundHundreds = (value) => Math.round(value / 100) * 100;
  const formatRub = (value) => `${Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} ₽`;

  let latestCalc = null;

  function updateCalc() {
    if (!calcForm || !calcArea) {
      return;
    }

    const selectedRadio = $("input[name='calc-service']:checked", calcForm);
    const serviceKey = selectedRadio ? selectedRadio.value : "geodesy";
    const service = CALC_SERVICES[serviceKey] || CALC_SERVICES.geodesy;

    const minimum = Number(calcArea.min);
    const maximum = Number(calcArea.max);
    const area = Number(calcArea.value);
    const isUrgent = Boolean(calcUrgent && calcUrgent.checked);
    const fillPercent = ((area - minimum) / (maximum - minimum)) * 100;

    calcArea.style.setProperty("--fill", `${fillPercent}%`);
    calcArea.setAttribute("aria-valuetext", `${area} га`);

    const rawTotal = service.base + service.perHectare * area;
    const total = roundHundreds(rawTotal * (isUrgent ? 1.18 : 1));
    const field = roundHundreds(total * service.shares.field);
    const processing = roundHundreds(total * service.shares.processing);
    const report = total - field - processing;
    const totalText = formatRub(total);

    if (calcAreaOutput) {
      calcAreaOutput.textContent = `${area} га`;
    }
    if (calcTotal) {
      calcTotal.textContent = `≈ ${totalText}`;
    }
    if (calcPartField) {
      calcPartField.textContent = formatRub(field);
    }
    if (calcPartProcessing) {
      calcPartProcessing.textContent = formatRub(processing);
    }
    if (calcPartReport) {
      calcPartReport.textContent = formatRub(report);
    }

    latestCalc = {
      serviceKey,
      leadService: service.leadService,
      label: service.label,
      area,
      isUrgent,
      total,
      totalText,
      summary: `${service.label}, ${area} га${isUrgent ? ", срочный выезд" : ""} — ${totalText}`,
    };
  }

  if (calcForm) {
    calcForm.addEventListener("input", updateCalc);
    calcForm.addEventListener("change", updateCalc);
    updateCalc();
  }

  /* ---------- Контактная форма ---------- */

  const leadForm = $("#lead-form");
  const leadName = $("#lead-name");
  const leadTask = $("#lead-task");
  const formContext = $("#form-context");
  const formSuccess = $("#form-success");
  const formSuccessText = $("#form-success-text");
  const formReset = $("#form-reset");
  let calcDraft = null;
  let contactFocusTimer = null;

  function showLeadContext(text) {
    if (!formContext) {
      return;
    }
    formContext.textContent = text;
    formContext.hidden = !text;
  }

  function restoreLeadForm() {
    if (!leadForm || !formSuccess) {
      return;
    }
    if (leadForm.hidden) {
      leadForm.reset();
      leadForm.hidden = false;
      formSuccess.hidden = true;
      showLeadContext("");
    }
  }

  function applyServiceToLead(serviceKey, contextText = "") {
    restoreLeadForm();
    if (leadTask && SERVICE_LABELS[serviceKey]) {
      leadTask.value = serviceKey;
    }
    if (contextText) {
      showLeadContext(contextText);
    }
    return leadTask ? leadTask.value : "";
  }

  function goToContact({ focusName = false } = {}) {
    const contact = $("#lead");
    if (!contact) {
      return;
    }

    if (window.location.hash !== "#lead") {
      window.history.replaceState(null, "", "#lead");
    }
    contact.scrollIntoView({ behavior: motionBehavior(), block: "start" });

    if (contactFocusTimer) {
      window.clearTimeout(contactFocusTimer);
      contactFocusTimer = null;
    }

    if (focusName && leadName) {
      contactFocusTimer = window.setTimeout(
        () => {
          contactFocusTimer = null;
          if (leadForm && !leadForm.hidden) {
            leadName.focus({ preventScroll: true });
          }
        },
        reduceMotion.matches ? 0 : 560
      );
    }
  }

  $$(".service__link[data-service]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const serviceKey = link.dataset.service || "complex";
      calcDraft = null;
      applyServiceToLead(
        serviceKey,
        `Вы выбрали направление «${SERVICE_LABELS[serviceKey] || SERVICE_LABELS.complex}». Опишите объект — подскажем, с каких данных начать.`
      );
      goToContact({ focusName: true });
    });
  });

  if (calcForm) {
    calcForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!latestCalc) {
        updateCalc();
      }
      if (!latestCalc) {
        return;
      }

      calcDraft = { ...latestCalc };
      applyServiceToLead(calcDraft.leadService);
      showLeadContext(
        `Ориентир из калькулятора: ${calcDraft.summary}. Он уже подставлен в направление заявки — можно скорректировать.`
      );
      goToContact({ focusName: true });
    });
  }

  if (leadForm && formSuccess) {
    leadForm.addEventListener("submit", (event) => {
      event.preventDefault();

      if (typeof leadForm.reportValidity === "function" && !leadForm.reportValidity()) {
        return;
      }

      const data = new FormData(leadForm);
      const name = String(data.get("name") || "").trim();
      const taskKey = String(data.get("task") || "");
      const taskLabel = SERVICE_LABELS[taskKey] || "Инженерные изыскания";

      let message = `${name}, спасибо! Заявка осталась в браузере и никуда не отправлена — это форма-пример. Направление: «${taskLabel}».`;
      if (calcDraft) {
        message += ` Ваш ориентир из калькулятора: ${calcDraft.summary}.`;
      }
      message += " В рабочем проекте здесь был бы ответ по указанному контакту.";

      if (formSuccessText) {
        formSuccessText.textContent = message;
      }

      leadForm.hidden = true;
      formSuccess.hidden = false;
      formSuccess.focus({ preventScroll: true });
    });
  }

  if (formReset && leadForm && formSuccess) {
    formReset.addEventListener("click", () => {
      leadForm.reset();
      leadForm.hidden = false;
      formSuccess.hidden = true;
      calcDraft = null;
      showLeadContext("");
      if (leadName) {
        leadName.focus({ preventScroll: true });
      }
    });
  }

  /* ---------- FAQ: открыт только один вопрос ---------- */

  const faqItems = $$(".faq-item");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (!item.open) {
        return;
      }
      faqItems.forEach((otherItem) => {
        if (otherItem !== item && otherItem.open) {
          otherItem.open = false;
        }
      });
    });
  });

  /* ---------- Диалог кейсов ---------- */

  const CASES = {
    terminal: {
      eyebrow: "Кейс 01 · Логистика",
      title: "Северный терминал",
      location: "Ленинградская область · 28 га",
      image: "assets/images/photos/case-northern-terminal.webp",
      alt: "Вид с высоты на современный логистический хаб: длинный тёмный склад, белые грузовики у освещённых погрузочных доков и лес на горизонте",
      text: "Бывшая промышленная площадка под новый складской хаб. Нужно было разобраться, что скрыто под верхним слоем грунта, и подготовить основу для планировки — без остановки соседних производств.",
      tasks: [
        "Сняли рельеф и существующую застройку на площади 28 га в масштабе 1:500.",
        "Пробурили 14 скважин, оценили несущую способность грунтов и уровень грунтовых вод.",
        "Объединили топографию, геологию и облако точек в общую цифровую модель для проектировщиков.",
      ],
      facts: [
        { label: "Площадь", value: "28 га" },
        { label: "Скважины", value: "14 шт." },
        { label: "Геодезическая основа", value: "М 1:500" },
        { label: "Срок до отчёта", value: "46 дней" },
      ],
      service: "complex",
    },
    river: {
      eyebrow: "Кейс 02 · Жильё",
      title: "Речная долина",
      location: "Тверская область · 16,4 га",
      image: "assets/images/photos/case-river-valley.webp",
      alt: "Вид с высоты на небольшой город у извилистой реки: дома с красными и серыми крышами, зелёные дворы, леса и утренний туман над водой",
      text: "Мастер-план малоэтажного района на берегу реки. Заказчику важно было заранее увидеть зоны подтопления, перепад высот и ограничения для будущей застройки.",
      tasks: [
        "Выполнили топографическую съёмку рельефа и береговой линии, собрали цифровую модель высот.",
        "Провели гидрологические наблюдения: оценили сезонные уровни воды и возможные зоны подтопления.",
        "Нанесли ограничения на мастер-план и помогли выбрать участки под первую очередь строительства.",
      ],
      facts: [
        { label: "Площадь", value: "16,4 га" },
        { label: "Точность модели", value: "±3 см" },
        { label: "Гидропосты", value: "3 точки" },
        { label: "Срок до отчёта", value: "32 дня" },
      ],
      service: "complex",
    },
    granite: {
      eyebrow: "Кейс 03 · Производство",
      title: "Гранит-2",
      location: "Свердловская область · 12 400 м²",
      image: "assets/images/photos/case-granite.webp",
      alt: "Инженер в жёлтой каске работает с лазерным сканером на штативе в действующем цехе среди крупных металлических колец, станков и подвесных кранов",
      text: "Действующий цех, который нельзя было останавливать. Нужно было получить актуальные обмерные чертежи и цифровой паспорт здания для будущей реконструкции.",
      tasks: [
        "Отсканировали цех и кровлю лазерным сканером, не прерывая производственный цикл.",
        "Собрали облако точек и проверили геометрию несущих конструкций и высотных отметок.",
        "Подготовили обмерные чертежи, развёртки и BIM-модель в удобном для проектировщиков формате.",
      ],
      facts: [
        { label: "Площадь цеха", value: "12 400 м²" },
        { label: "Простои производства", value: "0 смен" },
        { label: "Точность модели", value: "±8 мм" },
        { label: "Срок до отчёта", value: "21 день" },
      ],
      service: "laser",
    },
  };

  const caseDialog = $("#case-dialog");
  const caseDialogContent = $("#case-dialog-content");
  const caseDialogClose = $("#case-dialog-close");
  let lastCaseTrigger = null;
  let pendingContactService = null;

  function openCase(caseId, trigger) {
    if (!caseDialog || !caseDialogContent) {
      return;
    }
    const item = CASES[caseId];
    if (!item) {
      return;
    }

    caseDialogContent.innerHTML = [
      '<div class="case-dialog__media">',
      `  <img src="${item.image}" alt="${item.alt}" width="1200" height="760">`,
      "</div>",
      '<div class="case-dialog__body">',
      "  <div>",
      `    <span class="eyebrow">${item.eyebrow}</span>`,
      `    <h2 class="case-dialog__title" id="case-dialog-title">${item.title}</h2>`,
      `    <p class="case-dialog__location">${item.location}</p>`,
      `    <p class="case-dialog__text">${item.text}</p>`,
      '    <h3 class="case-dialog__subtitle">Что сделали</h3>',
      `    <ul class="case-dialog__tasks">${item.tasks.map((task) => `<li>${task}</li>`).join("")}</ul>`,
      `    <a class="btn btn--blue case-dialog__cta" href="#lead" data-dialog-contact data-service="${item.service}">Хочу похожий проект <span class="btn__arrow" aria-hidden="true">↗</span></a>`,
      '    <p class="case-dialog__note">История из практики — пример реального проекта: названия, объекты, сроки и показатели переработаны для публикации. Настоящие клиенты и материалы не раскрываются из-за NDA.</p>',
      "  </div>",
      '  <div class="case-dialog__facts" role="group" aria-label="Ключевые параметры кейса">',
      item.facts
        .map(
          (fact) =>
            `    <div class="case-dialog__fact"><span>${fact.label}</span><strong>${fact.value}</strong></div>`
        )
        .join(""),
      "  </div>",
      "</div>",
    ].join("\n");

    caseDialog.setAttribute("aria-labelledby", "case-dialog-title");
    lastCaseTrigger = trigger || document.activeElement;
    pendingContactService = null;

    if (typeof caseDialog.showModal === "function") {
      if (!caseDialog.open) {
        caseDialog.showModal();
      }
    } else {
      caseDialog.setAttribute("open", "");
    }

    document.body.classList.add("dialog-open");
    const scrollArea = $(".case-dialog__scroll", caseDialog);
    if (scrollArea) {
      scrollArea.scrollTop = 0;
    }
  }

  function closeCaseDialog() {
    if (!caseDialog || !caseDialog.open) {
      return;
    }
    if (typeof caseDialog.close === "function") {
      caseDialog.close();
    } else {
      caseDialog.removeAttribute("open");
      caseDialog.dispatchEvent(new Event("close"));
    }
  }

  if (caseDialog && caseDialogContent) {
    $$(".project__hit[data-project]").forEach((button) => {
      button.addEventListener("click", () => {
        openCase(button.dataset.project || "", button);
      });
    });

    if (caseDialogClose) {
      caseDialogClose.addEventListener("click", closeCaseDialog);
    }

    caseDialog.addEventListener("click", (event) => {
      if (event.target === caseDialog) {
        closeCaseDialog();
      }
    });

    caseDialogContent.addEventListener("click", (event) => {
      const contactButton = event.target.closest("[data-dialog-contact]");
      if (!contactButton) {
        return;
      }
      event.preventDefault();
      pendingContactService = contactButton.dataset.service || "complex";
      closeCaseDialog();
    });

    caseDialog.addEventListener("close", () => {
      document.body.classList.remove("dialog-open");
      const trigger = lastCaseTrigger;
      lastCaseTrigger = null;

      if (pendingContactService) {
        const serviceKey = pendingContactService;
        pendingContactService = null;
        calcDraft = null;
        applyServiceToLead(
          serviceKey,
          `Вы выбрали направление «${SERVICE_LABELS[serviceKey] || SERVICE_LABELS.complex}». Опишите объект — подскажем, с каких данных начать.`
        );
        goToContact({ focusName: true });
      } else if (trigger && document.contains(trigger)) {
        trigger.focus({ preventScroll: true });
      }
    });
  }

  /* ---------- Лента документов ---------- */

  const certificatesTrack = $("#certificates-track");
  const certificatesPrev = $("#cert-prev");
  const certificatesNext = $("#cert-next");

  if (certificatesTrack && certificatesPrev && certificatesNext) {
    const updateCertificateControls = () => {
      const maxScroll = Math.max(0, certificatesTrack.scrollWidth - certificatesTrack.clientWidth);
      const atStart = certificatesTrack.scrollLeft <= 2;
      const atEnd = certificatesTrack.scrollLeft >= maxScroll - 2;
      certificatesPrev.disabled = atStart;
      certificatesNext.disabled = atEnd;
    };

    const moveCertificates = (direction) => {
      const firstCard = $(".cert-doc", certificatesTrack);
      const styles = window.getComputedStyle(certificatesTrack);
      const gap = parseFloat(styles.columnGap || styles.gap) || 0;
      const step = firstCard ? firstCard.getBoundingClientRect().width + gap : certificatesTrack.clientWidth * 0.8;
      certificatesTrack.scrollBy({
        left: direction * step,
        behavior: motionBehavior(),
      });
    };

    certificatesPrev.addEventListener("click", () => moveCertificates(-1));
    certificatesNext.addEventListener("click", () => moveCertificates(1));
    certificatesTrack.addEventListener("scroll", updateCertificateControls, { passive: true });
    window.addEventListener("resize", updateCertificateControls);
    updateCertificateControls();
  }
})();
