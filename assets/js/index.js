/* 공수·일당 실수령액 계산기 */
(function () {
  "use strict";

  var C = window.CalcCore;
  if (!C) return;

  var $ = function (id) {
    return document.getElementById(id);
  };

  var dailyEl = $("dailyRate");
  var unitsEl = $("units");
  var daysEl = $("workDays");
  var mode = "f33";
  var payment = "lump";

  var MODE_LABEL = {
    f33: "3.3% 사업소득",
    f22: "2.2% 사업소득 (2027)",
    daily: "일용근로소득세",
    gross: "세전 (미공제)"
  };

  var MODE_NOTE = {
    f33:
      "3.3%는 소득세 3%와 지방소득세 0.3%를 합한 비율입니다. 다음 해 5월 종합소득세 신고에서 실제 세금이 정산되므로, 지금 떼는 세금은 ‘미리 내는 세금’입니다.",
    f22:
      "2027년 1월 1일 이후 지급분부터 적용되는 2.2% 기준입니다. 2026년에 지급받는 금액은 아직 3.3%가 적용됩니다.",
    daily:
      "일용근로소득은 일급 15만 원을 공제한 뒤 6%를 적용하고, 산출세액의 55%를 빼서 실효 2.7%가 됩니다. 4대보험·소개비는 포함하지 않았습니다.",
    gross: "세금을 떼지 않은 금액입니다. 실제 통장에 들어오는 금액은 원천징수 방식에 따라 달라집니다."
  };

  function won(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function readDaily() {
    return C.num(dailyEl.value);
  }

  function readUnits() {
    var v = parseFloat(unitsEl.value);
    if (!isFinite(v) || v <= 0) return 0;
    return Math.min(31, v);
  }

  function readDays() {
    var v = parseInt(daysEl.value, 10);
    if (!isFinite(v) || v < 0) return 0;
    return Math.min(31, v);
  }

  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }

  function calc() {
    var daily = readDaily();
    var units = readUnits();
    var days = readDays();
    var gross = Math.floor(daily * units * days);

    var result;
    if (mode === "f33") result = C.tax33(gross);
    else if (mode === "f22") result = C.tax22(gross);
    else if (mode === "daily") result = C.dailyTax(daily * units, days, payment);
    else result = { gross: gross, income: 0, local: 0, total: 0, net: gross };

    var net = Math.max(0, result.net);
    var perDay = days > 0 ? net / days : 0;
    var taxTotal = result.total || 0;

    setText("netAmount", won(net));
    setText("resultMode", MODE_LABEL[mode]);
    setText("netSub", "세전 " + won(gross) + "원 · 공제 " + won(taxTotal) + "원");
    setText("grossAmount", won(gross) + "원");
    setText("incomeTax", won(result.income || 0) + "원");
    setText("localTax", won(result.local || 0) + "원");
    setText("totalTax", won(taxTotal) + "원");
    setText("perDayNet", won(perDay) + "원");

    var note = MODE_NOTE[mode];
    if (mode === "daily") {
      if (result.withheld) {
        note += " 지급 건별 소득세가 1,000원 이상이라 원천징수됩니다.";
      } else if (result.rawDay > 0) {
        note += " 지급 건별 소득세가 1,000원 미만이라 소액부징수로 0원입니다.";
      } else {
        note += " 일급 15만 원 이하라 소득세가 0원입니다.";
      }
      note +=
        payment === "daily"
          ? " 매일 지급받는 기준입니다."
          : " 여러 날치를 모아 한 번에 받는 기준입니다.";
    }
    setText("resultNote", note);

    var panel = document.querySelector(".result-amount");
    if (panel) {
      panel.classList.remove("is-updated");
      void panel.offsetWidth;
      panel.classList.add("is-updated");
    }

    updateCompare(gross, daily, units, days);
    updateCopy(gross, net, taxTotal, perDay, days, result.income || 0);
  }

  function updateCompare(gross, daily, units, days) {
    var set = C.modeSet(daily, units, days, payment);
    var cells = [
      { key: "f33", el: "compare33" },
      { key: "f22", el: "compare22" },
      { key: "daily", el: "compareDaily" }
    ];

    var values = {
      f33: set.f33.net,
      f22: set.f22.net,
      daily: set.daily.net
    };

    var best = "f33";
    if (values.f22 > values[best]) best = "f22";
    if (values.daily > values[best]) best = "daily";

    cells.forEach(function (c) {
      var box = $(c.el);
      if (!box) return;
      var valueEl = box.querySelector(".cc-value");
      var diffEl = box.querySelector(".cc-diff");
      if (valueEl) valueEl.textContent = won(values[c.key]) + "원";

      var diff = values[c.key] - values.f33;
      if (diffEl) {
        if (c.key === "f33") diffEl.textContent = "기준";
        else if (diff > 0) diffEl.textContent = "3.3%보다 +" + won(diff) + "원";
        else if (diff < 0) diffEl.textContent = "3.3%보다 " + won(diff) + "원";
        else diffEl.textContent = "3.3%와 같음";
      }

      box.classList.toggle("is-best", c.key === best);
      var label = box.querySelector(".cc-tag");
      if (label) label.textContent = c.key === best ? "최대" : "";
    });
  }

  function updateCopy(gross, net, taxTotal, perDay, days, incomeTax) {
    var lines = [
      "[일당계산소] 공수·일당 실수령액",
      "일당 " +
        won(readDaily()) +
        "원 × " +
        readUnits() +
        "공수 × " +
        days +
        "일 = " +
        won(gross) +
        "원",
      "세금 방식: " + MODE_LABEL[mode],
      "공제 " + won(taxTotal) + "원 (소득세 " + won(incomeTax) + "원 포함)",
      "실수령액 " + won(net) + "원 (하루 " + won(perDay) + "원)",
      "2026년 기준 참고용 · 일당계산소"
    ];
    setText("copySummary", lines.join("\n"));
  }

  /* 공수 칩 */
  document.querySelectorAll("#unitChips .chip").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var v = btn.getAttribute("data-units");
      unitsEl.value = v;
      document.querySelectorAll("#unitChips .chip").forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      calc();
    });
  });

  unitsEl.addEventListener("input", function () {
    var v = unitsEl.value;
    document.querySelectorAll("#unitChips .chip").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-units") === v);
    });
  });

  /* 근무일수 스테퍼·빠른 선택 */
  document.querySelectorAll(".stepper button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var step = parseInt(btn.getAttribute("data-step"), 10) || 0;
      var v = Math.max(0, Math.min(31, readDays() + step));
      daysEl.value = String(v);
      syncDayQuick();
      calc();
    });
  });

  document.querySelectorAll("[data-days]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      daysEl.value = btn.getAttribute("data-days");
      syncDayQuick();
      calc();
    });
  });

  function syncDayQuick() {
    document.querySelectorAll("[data-days]").forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-days") === daysEl.value);
    });
  }

  /* 세금 방식 */
  document.querySelectorAll(".segment[data-mode]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      mode = btn.getAttribute("data-mode");
      document.querySelectorAll(".segment[data-mode]").forEach(function (b) {
        var on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-checked", on ? "true" : "false");
      });
      var detail = $("dailyDetail");
      if (detail) {
        detail.classList.toggle("is-visible", mode === "daily");
      }
      calc();
    });
  });

  /* 일용 지급 방식 */
  document.querySelectorAll("[data-payment]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      payment = btn.getAttribute("data-payment");
      document.querySelectorAll("[data-payment]").forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      calc();
    });
  });

  ["dailyRate", "units", "workDays"].forEach(function (id) {
    var el = $(id);
    if (el) {
      el.addEventListener("input", calc);
      el.addEventListener("change", calc);
    }
  });

  calc();
})();
