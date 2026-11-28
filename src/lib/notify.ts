/** Fire-and-forget toast. The workspace listens and stacks them bottom-right. */
export function notify(message: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("branly-toast", { detail: message }));
}
