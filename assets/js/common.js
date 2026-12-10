/* ==========================================================================
   일당계산소 공통 스크립트: 모바일 메뉴, 금액 입력, 결과 복사
   ========================================================================== */
(function () {
  "use strict";

  /* 모바일 메뉴 */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("mainNav");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    document.addEventListener("click", function (e) {
      if (!nav.classList.contains("is-open")) return;
      if (nav.contains(e.target) || toggle.contains(e.target)) return;
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  /* 폼 제출로 페이지가 새로고침되지 않게 합니다. */
  document.querySelectorAll("form").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
    });
  });

  /* 금액 입력: 숫자만 남기고 천 단위 쉼표 */
  function digits(value) {
    return String(value || "").replace(/[^0-9]/g, "");
  }

  function format(value) {
    var d = digits(value);
    if (!d) return "";
    return String(parseInt(d, 10)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  document.querySelectorAll("[data-money]").forEach(function (el) {
    el.addEventListener("input", function () {
      var d = digits(el.value);
      el.value = d ? format(d) : "";
    });
    el.addEventListener("blur", function () {
      el.value = format(el.value);
    });
  });

  /* 소수 입력: 숫자와 소수점 한 개 */
  document.querySelectorAll("[data-decimal]").forEach(function (el) {
    el.addEventListener("input", function () {
      var v = el.value.replace(/[^0-9.]/g, "");
      var parts = v.split(".");
      if (parts.length > 2) v = parts[0] + "." + parts.slice(1).join("");
      el.value = v;
    });
    el.addEventListener("blur", function () {
      var n = parseFloat(el.value);
      if (isFinite(n)) el.value = String(Math.round(n * 100) / 100);
    });
  });

  /* 숫자 입력 (정수) */
  document.querySelectorAll("[data-int]").forEach(function (el) {
    el.addEventListener("input", function () {
      el.value = el.value.replace(/[^0-9]/g, "");
    });
  });

  /* 결과 복사 */
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = document.querySelector(btn.getAttribute("data-copy"));
      if (!target) return;
      var text = target.textContent.trim();
      var done = function () {
        var old = btn.getAttribute("data-label") || btn.textContent.trim();
        btn.setAttribute("data-label", old);
        btn.textContent = "복사됨";
        window.setTimeout(function () {
          btn.textContent = old;
        }, 1600);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {
          fallback(text, done);
        });
      } else {
        fallback(text, done);
      }
    });
  });

  function fallback(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      done();
    } catch (e) {
      /* ignore */
    }
    document.body.removeChild(ta);
  }

  /* 현재 연도 */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
