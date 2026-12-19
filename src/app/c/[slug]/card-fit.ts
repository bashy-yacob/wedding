// כרטיס הספירה צריך להיכנס כולו במסך הראשון, בלי לגלול — בכל גודל מסך,
// בכל ערכת עיצוב ועם שמות ארוכים. במקום לנחש מראש, מודדים: אם הכרטיס
// גולש מתחתית המסך, מקטינים את כל המידות שבתוכו (--fit) עד שהוא נכנס.
// כשגם בגודל המינימלי זה לא נכנס (שמות ארוכים מאוד), רק השמות (--fit-n) קטנים עוד.
//
// הקוד נשלח כמחרוזת כדי לרוץ מיד אחרי ה-HTML (לפני הציור הראשון, בלי קפיצה),
// ואותה פונקציה רצה שוב מ-CardFit בשינוי גודל חלון ואחרי טעינת הגופנים.

export const CARD_FIT_FN = `function(){
  var card = document.querySelector("main.v2 > .v2-hero .v2-card");
  var hero = card && card.closest(".v2-hero");
  if (!card || !hero) return;
  var docTop = function (el) { var t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; };
  hero.style.setProperty("--hero-top", docTop(hero) + "px");
  var set = function (f, n) {
    card.style.setProperty("--fit", f.toFixed(3));
    card.style.setProperty("--fit-n", n.toFixed(3));
  };
  var room = window.innerHeight - 20;
  var fits = function () { return docTop(card) + card.offsetHeight <= room; };
  var min = window.innerWidth < 520 ? 0.72 : 0.55;
  // חיפוש בינארי על מקדם אחד; setter מקבל את המקדם ומחזיר אם נכנס
  var search = function (lo, hi, apply) {
    for (var i = 0; i < 7; i++) {
      var mid = (lo + hi) / 2;
      apply(mid);
      if (fits()) lo = mid; else hi = mid;
    }
    apply(lo);
  };
  set(1, 1);
  if (fits()) return;
  // שלב 1: הכול קטן יחד באותו יחס
  set(min, min);
  if (!fits()) {
    // שלב 2: גם בגודל המינימלי זה לא נכנס (שמות ארוכים מאוד) — רק השמות קטנים עוד
    search(0.3, min, function (n) { set(min, n); });
    return;
  }
  search(min, 1, function (f) { set(f, f); });
}`;

export const cardFitScript = `(function(){try{(${CARD_FIT_FN})()}catch(e){}})();`;
