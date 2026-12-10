/* 3.3% vs 2.2% vs 일용직 비교 계산기 */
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

  function won(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function num(el, def) {
    var v = parseFloat(String(el.value).replace(/[^0-9.]/g, ""));
    return isFinite(v) ? v : def;
  }

  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }

  function calc() {
    var daily = num(dailyEl, 0);
    var units = Math.max(0, Math.min(31, num(unitsEl, 1)));
    var days = Math.max(0, Math.min(31, parseInt(daysEl.value, 10) || 0));

    var set = C.modeSet(daily, units, days, "lump");
    var gross = set.gross;
    var rows = {
      f33: set.f33,
      f22: set.f22,
      daily: set.daily
    };

    var maxTax = Math.max(rows.f33.total, rows.f22.total, rows.daily.total, 1);

    ["33", "22", "daily"].forEach(function (key) {
      var r = key === "33" ? rows.f33 : key === "22" ? rows.f22 : rows.daily;
      setText("t" + key + "Income", won(r.income) + "원");
      setText("t" + key + "Local", won(r.local) + "원");
      setText("t" + key + "Total", won(r.total) + "원");
      setText("t" + key + "Net", won(r.net) + "원");

      var diff = r.net - rows.f33.net;
      var diffText = key === "33" ? "기준" : diff > 0 ? "+" + won(diff) + "원" : diff < 0 ? won(diff) + "원" : "0원";
      setText("t" + key + "Diff", diffText);

      var fill = $("bar" + key + "Fill");
      if (fill) fill.style.width = (r.total / maxTax) * 100 + "%";
      setText("bar" + key + "Value", won(r.total) + "원");
    });

    setText("grossTotal", won(gross) + "원");
    setText("grossSub", "일당 " + won(daily) + "원 × " + units + "공수 × " + days + "일");
    setText("t33TotalSum", won(rows.f33.total) + "원");
    setText("t22TotalSum", won(rows.f22.total) + "원");
    setText("tDailyTotalSum", won(rows.daily.total) + "원");

    var best = "f33";
    if (rows.f22.net > rows[best].net) best = "f22";
    if (rows.daily.net > rows[best].net) best = "daily";

    var bestNames = { f33: "3.3% 사업소득", f22: "2.2% 사업소득", daily: "일용근로소득세" };
    var bestAmount = rows[best].net;
    var gap = bestAmount - rows.f33.net;

    setText("bestMode", bestNames[best]);
    setText("bestAmount", won(bestAmount) + "원");
    setText(
      "bestNote",
      best === "f33"
        ? "세 방식의 공제액이 같거나 3.3%가 가장 많습니다."
        : "3.3%로 계산한 실수령액보다 " + won(gap) + "원 많습니다. 다만 실제 적용은 소득 종류와 자격에 따릅니다."
    );

    setText("annual33", won(rows.f33.net * 12) + "원");
    setText("annual22", won(rows.f22.net * 12) + "원");
    setText("annualDaily", won(rows.daily.net * 12) + "원");
    setText("annualDiff", won((rows.f33.total - rows.f22.total) * 12) + "원");

    var bestBox = $("bestBox");
    if (bestBox) bestBox.classList.toggle("is-daily", best === "daily");

    setText(
      "copySummary",
      [
        "[일당계산소] 세금 방식 비교",
        "일당 " + won(daily) + "원 × " + units + "공수 × " + days + "일 = " + won(gross) + "원",
        "3.3%: 공제 " + won(rows.f33.total) + "원 → " + won(rows.f33.net) + "원",
        "2.2%: 공제 " + won(rows.f22.total) + "원 → " + won(rows.f22.net) + "원",
        "일용직: 공제 " + won(rows.daily.total) + "원 → " + won(rows.daily.net) + "원",
        "2026년 기준 참고용 · 일당계산소"
      ].join("\n")
    );
  }

  ["dailyRate", "units", "workDays"].forEach(function (id) {
    var el = $(id);
    if (el) {
      el.addEventListener("input", calc);
      el.addEventListener("change", calc);
    }
  });

  calc();
})();
