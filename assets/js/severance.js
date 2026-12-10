/* 건설일용직 퇴직공제금 · 실업급여 모의 계산기 */
(function () {
  "use strict";

  var C = window.CalcCore;
  if (!C) return;

  var $ = function (id) {
    return document.getElementById(id);
  };

  var fundRate = 8200;
  var customMode = false;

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

  /* ---------- 탭 ---------- */

  document.querySelectorAll(".tab[data-tab]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var tab = btn.getAttribute("data-tab");
      document.querySelectorAll(".tab[data-tab]").forEach(function (b) {
        var on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
      document.querySelectorAll(".tab-panel").forEach(function (p) {
        p.hidden = p.id !== "panel-" + tab;
      });
    });
  });

  /* ---------- 퇴직공제금 ---------- */

  document.querySelectorAll("[data-rate]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var v = btn.getAttribute("data-rate");
      customMode = v === "custom";
      if (!customMode) fundRate = parseInt(v, 10);
      document.querySelectorAll("[data-rate]").forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      var custom = $("customRateWrap");
      if (custom) custom.hidden = !customMode;
      calcFund();
    });
  });

  function calcFund() {
    if (customMode) fundRate = num($("customRate"), 8200);
    var days = Math.max(0, Math.floor(num($("fundDays"), 0)));
    var r = C.severanceFund(days, fundRate);

    setText("fundAmount", won(r.amount) + "원");
    setText("fundAmount2", won(r.amount) + "원");
    setText("fundDaysOut", r.days + "일");
    setText("fundDaysOut2", r.days + "일");
    setText("fundRateOut", won(r.unitAmount) + "원");
    setText("fundRateOut2", won(r.unitAmount) + "원");
    setText("fundRemain", r.eligibleNow ? "0일" : Math.max(0, 252 - r.days) + "일");

    var status = $("fundStatus");
    if (status) {
      status.textContent = r.eligibleNow
        ? "252일 이상 적립했습니다. 건설업에서 완전히 퇴직하거나 만 60세가 되면 청구할 수 있습니다."
        : "아직 252일 미만입니다. 만 65세 이상이거나 사망한 경우에 청구할 수 있고, 그 전까지 적립을 이어갈 수 있습니다.";
      status.classList.toggle("warn", !r.eligibleNow);
    }

    setText(
      "copySummaryFund",
      [
        "[일당계산소] 퇴직공제금 모의계산",
        "적립일수 " + r.days + "일 × " + won(r.unitAmount) + "원 = " + won(r.amount) + "원",
        "이자·퇴직소득세·미상환 대부금은 반영하지 않은 원금입니다.",
        "2026년 기준 참고용 · 일당계산소"
      ].join("\n")
    );
  }

  /* ---------- 실업급여 ---------- */

  function calcBenefit() {
    var monthly = num($("monthlyWage"), 0);
    var age = num($("age"), 40);
    var tenure = $("tenure") ? $("tenure").value : "1to3";
    var hours = num($("dailyHours"), 8);

    if (monthly <= 0) {
      setText("benefitDaily", "0원");
      setText("benefitTotal", "0원");
      setText("benefitMonthly", "월 0원");
      setText("benefitApplied", "월평균임금을 입력하세요");
      return;
    }

    var b = C.unemployment({
      monthlyWage: monthly,
      age: age,
      tenure: tenure,
      hours: hours
    });

    setText("benefitDaily", won(b.daily) + "원");
    setText("benefitDays", b.days + "일");
    setText("benefitTotal", won(b.total) + "원");
    setText("benefitBase", won(b.base) + "원");
    setText("benefitRaw", won(b.raw) + "원");
    setText("benefitFloor", won(b.floor) + "원");
    setText("benefitCap", won(b.cap) + "원");
    setText("benefitApplied", b.applied);
    setText("benefitMonthly", "월 약 " + won(b.daily * 30) + "원 (30일 기준)");

    setText(
      "copySummaryBenefit",
      [
        "[일당계산소] 실업급여 모의계산",
        "이직 전 3개월 월평균임금 " + won(monthly) + "원",
        "1일 구직급여 " + won(b.daily) + "원 (" + b.applied + ")",
        "소정급여일수 " + b.days + "일 → 총 " + won(b.total) + "원",
        "2026년 이직자 기준 참고용 · 일당계산소"
      ].join("\n")
    );
  }

  ["fundDays", "customRate"].forEach(function (id) {
    var el = $(id);
    if (el) {
      el.addEventListener("input", calcFund);
      el.addEventListener("change", calcFund);
    }
  });

  ["monthlyWage", "age", "tenure", "dailyHours"].forEach(function (id) {
    var el = $(id);
    if (el) {
      el.addEventListener("input", calcBenefit);
      el.addEventListener("change", calcBenefit);
    }
  });

  calcFund();
  calcBenefit();
})();
