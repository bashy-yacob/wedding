import type { UpayForm } from "@/lib/upay";

/** מעבר לעמוד התשלום: שולח טופס POST לכתובת של Upay מהדפדפן. */
export function submitUpayForm({ action, fields }: UpayForm) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = action;
  form.acceptCharset = "UTF-8";
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}
