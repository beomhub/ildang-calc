/* ==========================================================================
   일당계산소 계산 코어
   순수 함수만 두어 브라우저와 테스트에서 같은 식을 씁니다.
   ========================================================================== */
(function (global) {
  "use strict";

  var MIN_WAGE_2026 = 10320;
  var MIN_WAGE_2027 = 10700;

  function num(v) {
    var n = typeof v === "number" ? v : parseFloat(String(v == null ? "" : v).replace(/[^0-9.-]/g, ""));
    return isFinite(n) ? n : 0;
  }

  function floorWon(n) {
    return Math.floor(n + 1e-7);
  }

  /* 원천징수 세액은 10원 미만을 버립니다. */
  function floor10(n) {
    return Math.floor((n + 1e-7) / 10) * 10;
  }

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function roundDays(v) {
    return clamp(Math.round(num(v) * 100) / 100, 0, 31);
  }

  /* ---------- 사업소득 원천징수 (3.3% / 2.2%) ---------- */

  function freelanceTax(gross, incomeRate, localRate) {
    gross = Math.max(0, floorWon(num(gross)));
    var income = floor10(gross * incomeRate);
    var local = floor10(income * 0.1);
    var total = income + local;
    return {
      gross: gross,
      income: income,
      local: local,
      total: total,
      net: gross - total,
      rate: incomeRate + localRate
    };
  }

  function tax33(gross) {
    return freelanceTax(gross, 0.03, 0.003);
  }

  function tax22(gross) {
    return freelanceTax(gross, 0.02, 0.002);
  }

  /* ---------- 일용근로소득세 ----------
     일급 15만원 공제 → 6% → 55% 세액공제 (= 과세분 2.7%)
     지급 건별 소득세가 1,000원 미만이면 소액부징수로 0원.
     payment: "daily" | "lump"
  */

  function dailyTax(unitWage, units, payment) {
    unitWage = Math.max(0, floorWon(num(unitWage)));
    var n = clamp(Math.round(num(units)), 0, 31);
    var exempt = 150000;
    var taxable = Math.max(0, unitWage - exempt);
    var rawDay = taxable * 0.027;
    var income = 0;
    var local = 0;
    var withheld = false;

    if (payment === "daily") {
      if (rawDay >= 1000) {
        var dayIncome = floor10(rawDay);
        income = dayIncome * n;
        local = floor10(dayIncome * 0.1) * n;
        withheld = true;
      }
    } else if (rawDay * n >= 1000) {
      income = floor10(rawDay * n);
      local = floor10(income * 0.1);
      withheld = true;
    }

    var gross = unitWage * n;
    var total = income + local;
    return {
      gross: gross,
      taxable: taxable,
      income: income,
      local: local,
      total: total,
      net: gross - total,
      withheld: withheld,
      unitWage: unitWage,
      units: n,
      rawDay: rawDay
    };
  }

  /* ---------- 세 방식 비교 ---------- */

  function modeSet(dailyWage, units, days, dailyPayment) {
    var gross = Math.max(0, floorWon(num(dailyWage) * num(units) * num(days)));
    var a = tax33(gross);
    var b = tax22(gross);
    var c = dailyTax(num(dailyWage) * num(units), days, dailyPayment || "lump");
    return {
      gross: gross,
      f33: a,
      f22: b,
      daily: c,
      exempt: {
        gross: gross,
        income: 0,
        local: 0,
        total: 0,
        net: gross,
        rate: 0
      }
    };
  }

  /* ---------- 연장·야간·휴일 ---------- */

  function weeklyHolidayPay(hourly, weeklyHours) {
    hourly = Math.max(0, num(hourly));
    var wh = Math.max(0, num(weeklyHours));
    if (wh < 15) {
      return { hours: 0, weekly: 0, monthly: 0 };
    }
    var holidayHours = (Math.min(wh, 40) / 40) * 8;
    var weekly = hourly * holidayHours;
    return {
      hours: holidayHours,
      weekly: weekly,
      monthly: weekly * 4.345
    };
  }

  function overtimePay(o) {
    o = o || {};
    var hourly = Math.max(0, num(o.hourly));
    var ot = Math.max(0, num(o.ot));
    var night = Math.max(0, num(o.night));
    var h8 = Math.max(0, num(o.holiday8));
    var hOver = Math.max(0, num(o.holidayOver));
    var fivePlus = o.fivePlus !== false;
    var weeklyHours = Math.max(0, num(o.weeklyHours));

    var otRate = fivePlus ? 1.5 : 1;
    var nightRate = fivePlus ? 0.5 : 0;
    var h8Rate = fivePlus ? 1.5 : 1;
    var hOverRate = fivePlus ? 2 : 1;

    var otPay = hourly * otRate * ot;
    var nightPay = hourly * nightRate * night;
    var holidayPay = hourly * (h8Rate * h8 + hOverRate * hOver);
    var total = otPay + nightPay + holidayPay;
    var holiday = weeklyHolidayPay(hourly, weeklyHours);

    return {
      hourly: hourly,
      ot: ot,
      night: night,
      holiday8: h8,
      holidayOver: hOver,
      fivePlus: fivePlus,
      otRate: otRate,
      nightRate: nightRate,
      h8Rate: h8Rate,
      hOverRate: hOverRate,
      otPay: otPay,
      nightPay: nightPay,
      holidayPay: holidayPay,
      total: total,
      holidayHours: holiday.hours,
      weeklyHoliday: holiday.weekly,
      monthlyHoliday: holiday.monthly,
      weeklyHours: weeklyHours
    };
  }

  /* ---------- 퇴직공제금 ---------- */

  function severanceFund(days, unitAmount) {
    days = Math.max(0, Math.floor(num(days)));
    unitAmount = Math.max(0, floorWon(num(unitAmount)));
    var amount = days * unitAmount;
    return {
      days: days,
      unitAmount: unitAmount,
      amount: amount,
      eligibleNow: days >= 252
    };
  }

  /* ---------- 구직급여(실업급여) ---------- */

  var TENURE_DAYS = {
    under1: [120, 120],
    "1to3": [150, 180],
    "3to5": [180, 210],
    "5to10": [210, 240],
    over10: [240, 270]
  };

  function benefitDays(age, tenure) {
    var row = TENURE_DAYS[tenure] || TENURE_DAYS["1to3"];
    return num(age) >= 50 ? row[1] : row[0];
  }

  function unemployment(o) {
    o = o || {};
    var monthly = Math.max(0, num(o.monthlyWage));
    var hours = clamp(num(o.hours) || 8, 1, 12);
    var age = Math.max(0, num(o.age));
    var tenure = o.tenure || "1to3";
    var base = monthly * 3 / 91;
    var raw = base * 0.6;
    var cap = 68100;
    var floor = MIN_WAGE_2026 * 0.8 * hours;
    var daily = Math.min(cap, Math.max(floor, raw));
    var applied = "평균임금의 60%";
    if (monthly <= 0) {
      daily = 0;
      applied = "월평균임금을 입력하세요";
    } else if (raw >= cap) {
      applied = "상한액 적용";
    } else if (raw <= floor) {
      applied = "하한액 적용";
    }
    var days = benefitDays(age, tenure);
    return {
      base: base,
      raw: raw,
      cap: cap,
      floor: floor,
      daily: daily,
      applied: applied,
      days: days,
      total: daily * days,
      hours: hours,
      age: age,
      tenure: tenure
    };
  }

  var api = {
    MIN_WAGE_2026: MIN_WAGE_2026,
    MIN_WAGE_2027: MIN_WAGE_2027,
    num: num,
    floorWon: floorWon,
    floor10: floor10,
    clamp: clamp,
    roundDays: roundDays,
    freelanceTax: freelanceTax,
    tax33: tax33,
    tax22: tax22,
    dailyTax: dailyTax,
    modeSet: modeSet,
    weeklyHolidayPay: weeklyHolidayPay,
    overtimePay: overtimePay,
    severanceFund: severanceFund,
    benefitDays: benefitDays,
    unemployment: unemployment
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.CalcCore = api;
})(typeof window !== "undefined" ? window : globalThis);
