/* ==========================================================================
   AnimateBox.dev — Section: Showcase - Cinema (HTML/JS)
   https://animatebox.dev

   Behaviour layer: an infinite horizontal slider. Wheel / swipe / arrow keys
   move one project at a time, the image inside every slide drifts on X
   (parallax), and a vertical thumbnail rail follows the same position.
   Also: dark / light switch (localStorage + system preference), header
   entrance fade and the mobile menu.

   Project data is read from the `.ab-showcase-cinema__source` list in the
   markup, so any backend only has to emit the same articles.

   Motion values:
   - position lerp 0.05 per frame, snap 500ms (cubic ease-out)
   - inner image parallax: 0.2 x offset, lerp 0.1, scale 1.5
   - wheel: one project per gesture, 400ms lock, 5px dead zone

   Factory: createShowcaseCinema(root, options) -> API
   ========================================================================== */
(function (global) {
  "use strict";

  var PREFIX = "ab-showcase-cinema";

  var DEFAULT_OPTIONS = {
    theme: null, // "light" | "dark" | null (storage / system)
    persist: true,
    storageKey: "ab-showcase-cinema-theme",
    /** Mirror the theme on <html> so the page backdrop can follow it. */
    syncDocumentTheme: true,
    respectReducedMotion: true,
    lerp: 0.05,
    parallaxLerp: 0.1,
    parallaxFactor: 0.2,
    buffer: 5,
    snapDuration: 500,
    wheelLockMs: 400,
    wheelDeadZone: 5,
    wheel: true,
    touch: true,
    keyboard: true,
    intro: true,
    introDuration: 0.75
  };

  function toArray(list) {
    return Array.prototype.slice.call(list || []);
  }

  function qsa(root, selector) {
    return toArray(root.querySelectorAll(selector));
  }

  function lerp(start, end, factor) {
    return start + (end - start) * factor;
  }

  function wrapIndex(index, length) {
    return ((Math.abs(index) % length) + length) % length;
  }

  function pad(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function prefersReducedMotion() {
    return !!(
      global.matchMedia &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function prefersDark() {
    return !!(
      global.matchMedia &&
      global.matchMedia("(prefers-color-scheme: dark)").matches
    );
  }

  function node(tag, className, text) {
    var el = global.document.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = text;
    return el;
  }

  function now() {
    return global.performance && global.performance.now
      ? global.performance.now()
      : Date.now();
  }

  function createShowcaseCinema(target, options) {
    var root =
      typeof target === "string" ? global.document.querySelector(target) : target;
    if (!root) return null;
    if (root.__abShowcaseCinema) return root.__abShowcaseCinema;

    var opts = Object.assign({}, DEFAULT_OPTIONS, options || {});
    var destroyed = false;
    var listeners = [];
    var animations = [];
    var rafId = 0;
    var resizeObserver = null;

    var list = root.querySelector("." + PREFIX + "__list");
    var railTrack = root.querySelector("." + PREFIX + "__rail-track");
    var source = root.querySelector("." + PREFIX + "__source");
    var header = root.querySelector("." + PREFIX + "__header");
    var themeButton = root.querySelector("[data-ab-theme-toggle]");
    var menuButton = root.querySelector("[data-ab-menu-toggle]");
    var nav = root.querySelector("." + PREFIX + "__nav");

    if (!list || !railTrack || !source) return null;

    function isStatic() {
      return opts.respectReducedMotion && prefersReducedMotion();
    }

    function on(el, type, handler, config) {
      if (!el) return;
      el.addEventListener(type, handler, config);
      listeners.push([el, type, handler, config]);
    }

    function offAll() {
      listeners.forEach(function (entry) {
        entry[0].removeEventListener(entry[1], entry[2], entry[3]);
      });
      listeners = [];
    }

    /* --------------------------------------------------------------------
       Theme
       -------------------------------------------------------------------- */
    var theme = "dark";

    function readStoredTheme() {
      if (!opts.persist) return null;
      try {
        var value = global.localStorage.getItem(opts.storageKey);
        return value === "dark" || value === "light" ? value : null;
      } catch (error) {
        return null;
      }
    }

    function storeTheme(value) {
      if (!opts.persist) return;
      try {
        global.localStorage.setItem(opts.storageKey, value);
      } catch (error) {
        /* storage may be unavailable (private mode / file://) */
      }
    }

    function applyTheme(next, persist) {
      theme = next === "dark" ? "dark" : "light";
      root.setAttribute("data-theme", theme);
      if (opts.syncDocumentTheme) {
        global.document.documentElement.setAttribute("data-ab-theme", theme);
      }

      if (themeButton) {
        themeButton.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
        themeButton.setAttribute(
          "aria-label",
          theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
        );
      }

      if (persist) storeTheme(theme);

      try {
        root.dispatchEvent(
          new CustomEvent("ab-theme-change", {
            detail: { theme: theme },
            bubbles: true
          })
        );
      } catch (error) {
        /* CustomEvent unavailable — ignore */
      }
    }

    function setTheme(next) {
      applyTheme(next, true);
    }

    function toggleTheme() {
      applyTheme(theme === "dark" ? "light" : "dark", true);
    }

    applyTheme(
      opts.theme === "dark" || opts.theme === "light"
        ? opts.theme
        : readStoredTheme() || (prefersDark() ? "dark" : "light"),
      false
    );

    on(themeButton, "click", toggleTheme);

    /* --------------------------------------------------------------------
       Mobile menu
       -------------------------------------------------------------------- */
    function setMenu(open) {
      root.classList.toggle("is-menu-open", !!open);
      if (menuButton) {
        menuButton.setAttribute("aria-expanded", open ? "true" : "false");
      }
    }

    on(menuButton, "click", function () {
      setMenu(!root.classList.contains("is-menu-open"));
    });

    if (nav) {
      qsa(nav, "a").forEach(function (link) {
        on(link, "click", function () {
          setMenu(false);
        });
      });
    }

    on(global.document, "click", function (event) {
      if (!root.classList.contains("is-menu-open")) return;
      if (menuButton && menuButton.contains(event.target)) return;
      if (nav && nav.contains(event.target)) return;
      setMenu(false);
    });

    on(global.document, "keydown", function (event) {
      if (event.key === "Escape") setMenu(false);
    });

    /* --------------------------------------------------------------------
       Project data (read from the source list)
       -------------------------------------------------------------------- */
    function readText(item, selector) {
      var found = item.querySelector(selector);
      return found ? found.textContent.trim() : "";
    }

    var projectData = qsa(source, "." + PREFIX + "__source-item").map(function (item) {
      return {
        title: readText(item, "." + PREFIX + "__source-title"),
        image: item.getAttribute("data-image") || "",
        category: readText(item, "." + PREFIX + "__source-category"),
        year: readText(item, "." + PREFIX + "__source-year"),
        link: item.getAttribute("data-link") || "#"
      };
    });

    if (!projectData.length) return null;

    var RAIL_ITEM_HEIGHT = 60;

    var state = {
      currentX: 0,
      targetX: 0,
      isDragging: false,
      isSnapping: false,
      snapStart: { time: 0, x: 0, target: 0 },
      lastScrollTime: now(),
      dragStart: { x: 0, scrollX: 0 },
      projects: new Map(),
      rail: new Map(),
      projectWidth: list.clientWidth || root.clientWidth || global.innerWidth,
      activeIndex: 0
    };

    var wheelLockUntil = 0;
    var totalLabel = pad(projectData.length);

    function getData(index) {
      return projectData[wrapIndex(index, projectData.length)];
    }

    function formatNum(index) {
      return pad(wrapIndex(index, projectData.length) + 1);
    }

    function createParallax(img) {
      var current = 0;
      return {
        update: function (scroll, index) {
          var targetShift = (-scroll - index * state.projectWidth) * opts.parallaxFactor;
          current = isStatic() ? targetShift : lerp(current, targetShift, opts.parallaxLerp);
          if (Math.abs(current - targetShift) > 0.01 || isStatic()) {
            img.style.transform = "translateX(" + current + "px) scale(1.5)";
          }
        }
      };
    }

    function applyProjectFocus(item, index) {
      var active = index === state.activeIndex;
      item.el.tabIndex = active ? 0 : -1;
      if (active) item.el.removeAttribute("aria-hidden");
      else item.el.setAttribute("aria-hidden", "true");
    }

    function createMain(index) {
      if (state.projects.has(index)) return;
      var data = getData(index);
      var num = formatNum(index);

      var el = node("a", PREFIX + "__project");
      el.href = data.link;
      el.setAttribute("aria-label", "View project: " + data.title);

      var frame = node("div", PREFIX + "__project-frame");
      var img = node("img");
      img.src = data.image;
      img.alt = data.title;
      img.draggable = false;
      frame.appendChild(img);

      var meta = node("div", PREFIX + "__project-meta");
      var top = node("div", PREFIX + "__project-meta-top");
      top.appendChild(node("span", PREFIX + "__project-num", num + " / " + totalLabel));
      var title = node("h2", PREFIX + "__project-title", data.title);
      var bottom = node("div", PREFIX + "__project-meta-bottom");
      bottom.appendChild(node("span", PREFIX + "__project-cat", data.category));
      bottom.appendChild(node("span", PREFIX + "__project-year", data.year));

      meta.appendChild(top);
      meta.appendChild(title);
      meta.appendChild(bottom);
      el.appendChild(frame);
      el.appendChild(meta);
      list.appendChild(el);

      var item = { el: el, parallax: createParallax(img) };
      state.projects.set(index, item);
      applyProjectFocus(item, index);
    }

    function createRail(index) {
      if (state.rail.has(index)) return;
      var data = getData(index);
      var num = formatNum(index);

      var el = node("button", PREFIX + "__rail-item");
      el.type = "button";
      el.setAttribute("data-index", String(index));
      el.setAttribute("aria-label", "Go to project " + num + " " + data.title);

      var thumb = node("span", PREFIX + "__rail-thumb");
      var img = node("img");
      img.src = data.image;
      img.alt = "";
      img.draggable = false;
      thumb.appendChild(img);

      el.appendChild(thumb);
      el.appendChild(node("span", PREFIX + "__rail-index", num));
      railTrack.appendChild(el);
      state.rail.set(index, { el: el });
    }

    function fillBuffer(from, to) {
      for (var i = from; i <= to; i += 1) {
        createMain(i);
        createRail(i);
      }
    }

    function syncElements() {
      var current = Math.round(-state.targetX / state.projectWidth);
      var min = current - opts.buffer;
      var max = current + opts.buffer;

      fillBuffer(min, max);

      [state.projects, state.rail].forEach(function (map) {
        map.forEach(function (item, index) {
          if (index < min || index > max) {
            item.el.remove();
            map["delete"](index);
          }
        });
      });
    }

    function snapToProject() {
      state.isSnapping = true;
      state.snapStart.time = now();
      state.snapStart.x = state.targetX;
      state.snapStart.target =
        -Math.round(-state.targetX / state.projectWidth) * state.projectWidth;
    }

    function updateSnap() {
      var duration = isStatic() ? 1 : opts.snapDuration;
      var progress = Math.min((now() - state.snapStart.time) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      state.targetX =
        state.snapStart.x + (state.snapStart.target - state.snapStart.x) * eased;
      if (progress >= 1) state.isSnapping = false;
    }

    function updatePositions() {
      var railY = (state.currentX * RAIL_ITEM_HEIGHT) / state.projectWidth;
      var activeIndex = Math.round(-state.currentX / state.projectWidth);
      var activeChanged = activeIndex !== state.activeIndex;
      state.activeIndex = activeIndex;

      state.projects.forEach(function (item, index) {
        var x = index * state.projectWidth + state.currentX;
        item.el.style.transform = "translateX(" + x + "px)";
        item.parallax.update(state.currentX, index);
        if (activeChanged) applyProjectFocus(item, index);
      });

      state.rail.forEach(function (item, index) {
        var y = index * RAIL_ITEM_HEIGHT + railY;
        item.el.style.transform = "translateY(" + y + "px)";
        item.el.classList.toggle("is-active", index === activeIndex);
      });
    }

    function animate() {
      if (destroyed) return;
      var time = now();

      if (
        !state.isSnapping &&
        !state.isDragging &&
        time - state.lastScrollTime > 100
      ) {
        var snapPoint =
          -Math.round(-state.targetX / state.projectWidth) * state.projectWidth;
        if (Math.abs(state.targetX - snapPoint) > 1) snapToProject();
      }

      if (state.isSnapping) updateSnap();
      if (!state.isDragging) {
        state.currentX = isStatic()
          ? state.targetX
          : state.currentX + (state.targetX - state.currentX) * opts.lerp;
      }

      syncElements();
      updatePositions();
      rafId = global.requestAnimationFrame(animate);
    }

    function currentIndex() {
      return Math.round(-state.targetX / state.projectWidth);
    }

    function navigateTo(index) {
      state.isSnapping = true;
      state.snapStart.time = now();
      state.snapStart.x = state.targetX;
      state.snapStart.target = -index * state.projectWidth;
      state.lastScrollTime = now();
    }

    fillBuffer(-opts.buffer, opts.buffer);
    root.classList.add("ab-sc--js");

    /* --------------------------------------------------------------------
       Input: wheel, touch, rail, keyboard
       -------------------------------------------------------------------- */
    on(
      root,
      "wheel",
      function (event) {
        if (!opts.wheel) return;
        event.preventDefault();
        state.lastScrollTime = now();
        var raw =
          Math.abs(event.deltaY) >= Math.abs(event.deltaX)
            ? event.deltaY
            : event.deltaX;
        if (Math.abs(raw) < opts.wheelDeadZone) return;
        var time = now();
        if (time < wheelLockUntil) return;
        wheelLockUntil = time + opts.wheelLockMs;
        navigateTo(currentIndex() + (raw > 0 ? 1 : -1));
      },
      { passive: false }
    );

    on(
      root,
      "touchstart",
      function (event) {
        if (!opts.touch) return;
        state.isDragging = true;
        state.isSnapping = false;
        state.dragStart = {
          x: event.touches[0].clientX,
          scrollX: state.targetX
        };
        state.lastScrollTime = now();
      },
      { passive: true }
    );

    on(
      root,
      "touchmove",
      function (event) {
        if (!state.isDragging) return;
        state.targetX =
          state.dragStart.scrollX +
          (event.touches[0].clientX - state.dragStart.x) * 1.5;
        state.lastScrollTime = now();
      },
      { passive: true }
    );

    function endDrag() {
      state.isDragging = false;
    }

    on(root, "touchend", endDrag);
    on(root, "touchcancel", endDrag);

    on(railTrack, "click", function (event) {
      var button = event.target.closest("." + PREFIX + "__rail-item");
      if (!button) return;
      var index = parseInt(button.getAttribute("data-index"), 10);
      if (isNaN(index)) return;
      navigateTo(index);
    });

    on(list, "click", function (event) {
      var link = event.target.closest("." + PREFIX + "__project");
      if (link && link.getAttribute("href") === "#") event.preventDefault();
    });

    on(global.document, "keydown", function (event) {
      if (!opts.keyboard) return;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        navigateTo(currentIndex() + 1);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        navigateTo(currentIndex() - 1);
      }
    });

    /* --------------------------------------------------------------------
       Resize — keep the same slide in view when the stage width changes
       -------------------------------------------------------------------- */
    function onResize() {
      var next = list.clientWidth || root.clientWidth;
      if (!next || next === state.projectWidth) return;
      var ratio = next / state.projectWidth;
      state.currentX *= ratio;
      state.targetX *= ratio;
      state.snapStart.x *= ratio;
      state.snapStart.target *= ratio;
      state.dragStart.scrollX *= ratio;
      state.projectWidth = next;
    }

    if (typeof global.ResizeObserver === "function") {
      resizeObserver = new global.ResizeObserver(onResize);
      resizeObserver.observe(list);
    } else {
      on(global, "resize", onResize);
    }

    /* --------------------------------------------------------------------
       Header entrance
       -------------------------------------------------------------------- */
    function playIntro() {
      if (!header || !opts.intro || isStatic() || !header.animate) return;
      var animation = header.animate(
        [
          { opacity: 0, transform: "translate3d(0, -20px, 0)" },
          { opacity: 1, transform: "translate3d(0, 0, 0)" }
        ],
        {
          duration: opts.introDuration * 1000,
          delay: 100,
          easing: "cubic-bezier(0.165, 0.84, 0.44, 1)",
          fill: "backwards"
        }
      );
      animations.push(animation);
      animation.finished
        .then(function () {
          animations = animations.filter(function (item) {
            return item !== animation;
          });
        })
        .catch(function () {
          /* cancelled */
        });
    }

    /* --------------------------------------------------------------------
       Public API
       -------------------------------------------------------------------- */
    function replay() {
      setMenu(false);
      animations.forEach(function (animation) {
        try {
          animation.cancel();
        } catch (error) {
          /* noop */
        }
      });
      animations = [];
      state.currentX = 0;
      state.targetX = 0;
      state.isSnapping = false;
      state.isDragging = false;
      state.lastScrollTime = now();
      playIntro();
    }

    function destroy() {
      destroyed = true;
      global.cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      animations.forEach(function (animation) {
        try {
          animation.cancel();
        } catch (error) {
          /* noop */
        }
      });
      animations = [];
      offAll();
      setMenu(false);

      state.projects.forEach(function (item) {
        item.el.remove();
      });
      state.rail.forEach(function (item) {
        item.el.remove();
      });
      state.projects.clear();
      state.rail.clear();

      root.classList.remove("ab-sc--js");
      delete root.__abShowcaseCinema;
    }

    var api = {
      root: root,
      replay: replay,
      destroy: destroy,
      next: function () {
        navigateTo(currentIndex() + 1);
      },
      prev: function () {
        navigateTo(currentIndex() - 1);
      },
      goTo: function (index) {
        navigateTo(index);
      },
      getIndex: function () {
        return wrapIndex(currentIndex(), projectData.length);
      },
      setTheme: setTheme,
      getTheme: function () {
        return theme;
      },
      toggleTheme: toggleTheme,
      setOptions: function (next) {
        Object.assign(opts, next || {});
        if (opts.theme === "light" || opts.theme === "dark") {
          applyTheme(opts.theme, true);
        }
      }
    };

    root.__abShowcaseCinema = api;

    playIntro();
    rafId = global.requestAnimationFrame(animate);
    return api;
  }

  global.createShowcaseCinema = createShowcaseCinema;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = createShowcaseCinema;
  }
})(typeof window !== "undefined" ? window : this);
