// ============================================================================
// compressImage.ts — הקטנת תמונת הזמנה בדפדפן לפני ההעלאה.
// תמונות מהטלפון שוקלות בדרך כלל 2–5MB; הזמנה מוצגת יפה גם ב-1600px.
// התוצאה: JPEG של כמה מאות KB במקום כמה MB — חוסך את רוב נפח ה-Storage.
// אם משהו נכשל (דפדפן ישן וכו') מחזירים את הקובץ המקורי, בלי לשבור העלאה.
// ============================================================================

const MAX_SIDE = 1600;
const QUALITY = 0.82;

export async function compressImage(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    // PNG שקוף → רקע לבן (JPEG לא תומך בשקיפות)
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", QUALITY),
    );
    if (!blob || blob.size >= file.size) return file;

    return new File([blob], "invitation.jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}
