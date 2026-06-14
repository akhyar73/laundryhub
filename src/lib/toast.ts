type ToastType = "success" | "error" | "info";

function dispatch(msg: string, type: ToastType) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("laundryhub:toast", { detail: { msg, type } })
  );
}

export const toast = {
  success: (msg: string) => dispatch(msg, "success"),
  error: (msg: string) => dispatch(msg, "error"),
  info: (msg: string) => dispatch(msg, "info"),
};
