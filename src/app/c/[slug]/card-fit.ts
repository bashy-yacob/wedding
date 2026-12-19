// כרטיס הספירה צריך להיכנס כולו במסך הראשון, בלי לגלול — בכל גודל מסך,
// בכל ערכת עיצוב ועם שמות ארוכים. במקום לנחש מראש, מודדים: אם הכרטיס
// גולש מתחתית המסך, מקטינים את כל המידות שבתוכו (--fit) עד שהוא נכנס.
// השמות קטנים קצת יותר מהר (--fit-n), כי הם בדרך כלל מה שמאריך את הכרטיס.
//
// הקוד נשלח כמחרוזת כדי לרוץ מיד אחרי ה-HTML (לפני הציור הראשון, בלי קפיצה),
// ואותה פונקציה רצה שוב מ-CardFit בשינוי גודל חלון ואחרי טעינת הגופנים.

export const CARD_FIT_FN = `function(){
  var card = document.querySelector("main.v2 > .v2-hero .v2-card");
  var hero = card && card.closest(".v2-hero");
  if (!card || !hero) return;
  var docTop = function (el) { var t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; };
  hero.style.setProperty("--hero-top", docTop(hero) + "px");
  var set = function (f) {
    card.style.setProperty("--fit", f.toFixed(3));
    card.style.setProperty("--fit-n", (f * f).toFixed(3));
  };
  var room = window.innerHeight - 12;
  var fits = function () { return docTop(card) + card.offsetHeight <= room; };
  var min = window.innerWidth < 520 ? 0.72 : 0.55;
  set(1);
  if (fits()) return;
  var lo = min, hi = 1;
  for (var i = 0; i < 7; i++) {
    var mid = (lo + hi) / 2;
    set(mid);
    if (fits()) lo = mid; else hi = mid;
  }
  set(lo);
}`;

export const cardFitScript = `(function(){try{(${CARD_FIT_FN})()}catch(e){}})();`;
