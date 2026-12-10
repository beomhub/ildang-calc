/* 연장·야간·휴일수당 + 주휴수당 계산기 */
(function () {
  "use strict";

  var C = window.CalcCore;
  if (!C) return;

  var $ = function (id) {
    return document.getElementById(id);
  };

  var wageType = "hourly";
  var wageEl = $("wageAmount");
  var monthlyHoursEl = $("monthlyHours");
  var weeklyHoursEl = $("weeklyHours");
  var workDaysEl = $("workDays");
  var fiveEl = $("fivePlus");

  var DEFAULTS = {
    hourly: 10320,
    daily: 82560,
    monthly: 2156880
  };

  var LABELS = {
    hourly: "통상시급",
    daily: "일당",
    monthly: "월 통상임금"
  };

  function won(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function num(el, def) {
    if (!el) return def;
    var v = parseFloat(String(el.value).replace(/[^0-9.]/g, ""));
    return isFinite(v) ? v : def;
  }

  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }

  function format(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function hourlyRate() {
    var amount = num(wageEl, 0);
    if (wageType === "daily") return amount / 8;
    if (wageType === "monthly") return amount / Math.max(1, num(monthlyHoursEl, 209));
    return amount;
  }

  function calc() {
    var hourly = hourlyRate();
    var fivePlus = fiveEl ? fiveEl.checked : true;
    var weeklyHours = num(weeklyHoursEl, 40);
    var workDays = num(workDaysEl, 20);

    var result = C.overtimePay({
      hourly: hourly,
      ot: num($("otHours"), 0),
      night: num($("nightHours"), 0),
      holiday8: num($("holiday8"), 0),
      holidayOver: num($("holidayOver"), 0),
      fivePlus: fivePlus,
      weeklyHours: weeklyHours
    });

    setText("hourlyRate", won(hourly) + "원");
    setText("otPay", won(result.otPay) + "원");
    setText("otMeta", result.otRate + "배 × " + result.ot + "시간");
    setText("nightPay", won(result.nightPay) + "원");
    setText("nightMeta", result.nightRate === 0 ? "5인 미만 · 가산 없음" : "0.5배 × " + result.night + "시간");
    setText("holidayPay", won(result.holidayPay) + "원");
    setText(
      "holidayMeta",
      result.h8Rate + "배 × " + result.holiday8 + "시간" +
        (result.holidayOver > 0 ? " + " + result.hOverRate + "배 × " + result.holidayOver + "시간" : "")
    );
    setText("totalExtra", won(result.total) + "원");
    setText("weeklyHoliday", won(result.weeklyHoliday) + "원");
    setText("holidayHours", result.holidayHours + "시간");
    setText("monthlyHoliday", won(result.monthlyHoliday) + "원");

    var weeks = 4.345;
    var baseMonthly = 0;
    var baseLabel = "";
    if (wageType === "hourly") {
      var baseHours = weeklyHours >= 40 ? 209 : (weeklyHours + result.holidayHours) * weeks;
      baseMonthly = hourly * baseHours;
      baseLabel = "기본급(주휴 포함) " + won(baseMonthly) + "원";
    } else if (wageType === "daily") {
      baseMonthly = num(wageEl, 0) * workDays;
      baseLabel = "일당 × " + workDays + "일 = " + won(baseMonthly) + "원 (주휴 별도)";
    } else {
      baseMonthly = num(wageEl, 0);
      baseLabel = "월 통상임금 " + won(baseMonthly) + "원 (주휴 포함)";
    }

    var monthlyTotal = baseMonthly + result.total;
    setText("monthlyTotal", won(monthlyTotal) + "원");
    setText("monthlyBaseLabel", baseLabel);

    var warn = $("fiveWarn");
    if (warn) warn.hidden = fivePlus;

    setText(
      "copySummary",
      [
        "[일당계산소] 연장·야간·휴일수당",
        "통상시급 " + won(hourly) + "원",
        "연장 " + won(result.otPay) + "원 / 야간 " + won(result.nightPay) + "원 / 휴일 " + won(result.holidayPay) + "원",
        "가산수당 합계 " + won(result.total) + "원",
        "주휴수당 " + won(result.weeklyHoliday) + "원(1주)",
        "월 예상 " + won(monthlyTotal) + "원 (세전)",
        "2026년 기준 참고용 · 일당계산소"
      ].join("\n")
    );
  }

  /* 임금 형태 */
  document.querySelectorAll(".segment[data-wage]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      wageType = btn.getAttribute("data-wage");
      document.querySelectorAll(".segment[data-wage]").forEach(function (b) {
        var on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-checked", on ? "true" : "false");
      });

      var label = $("wageLabel");
      if (label) label.textContent = LABELS[wageType];
      var hint = $("wageHint");
      if (hint) {
        hint.textContent =
          wageType === "hourly"
            ? "2026년 최저임금은 10,320원입니다."
            : wageType === "daily"
            ? "1일 8시간 기준 일당입니다. 통상시급은 일당 ÷ 8로 계산합니다."
            : "월급제는 월 통상임금 ÷ 기준시간(보통 209시간)으로 시급을 구합니다.";
      }

      if (!wageEl.value || [DEFAULTS.hourly, DEFAULTS.daily, DEFAULTS.monthly].indexOf(num(wageEl, 0)) >= 0) {
        wageEl.value = format(DEFAULTS[wageType]);
      }

      var monthlyWrap = $("monthlyHoursWrap");
      if (monthlyWrap) monthlyWrap.hidden = wageType !== "monthly";
      var daysWrap = $("workDaysWrap");
      if (daysWrap) daysWrap.hidden = wageType !== "daily";

      calc();
    });
  });

  ["wageAmount", "monthlyHours", "weeklyHours", "workDays", "otHours", "nightHours", "holiday8", "holidayOver"].forEach(function (id) {
    var el = $(id);
    if (el) {
      el.addEventListener("input", calc);
      el.addEventListener("change", calc);
    }
  });

  if (fiveEl) fiveEl.addEventListener("change", calc);

  calc();
})();
