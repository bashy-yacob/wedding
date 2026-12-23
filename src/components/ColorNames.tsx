/** מספר הצבעים ב-light-themes.css (‎.cn-0 עד ‎.cn-3) */
const COLORS = 4;

/**
 * השם על הכרטיס. בערכת "קשת" כל אות בצבע אחר, ובשאר הערכות טקסט רגיל.
 * קורא מסך מקבל את השם שלם. מילה לא נשברת באמצע, וניקוד נשאר צמוד לאות שלו.
 */
export function ColorNames({ theme, children }: { theme: string; children: string }) {
  if (theme !== "retro") return <>{children}</>;
  let n = 0;
  return (
    <>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">
        {children.split(/(\s+)/).map((word, i) =>
          word.trim() ? (
            <span key={i} className="cn-word">
              {(word.match(/\P{M}\p{M}*/gu) ?? [word]).map((letter, j) => (
                <span key={j} className={`cn-${n++ % COLORS}`}>{letter}</span>
              ))}
            </span>
          ) : (
            " "
          ),
        )}
      </span>
    </>
  );
}
