export async function screenshotIframe(iframe: HTMLIFrameElement, filename: string): Promise<void> {
  const body = iframe.contentDocument?.body as HTMLElement | undefined;
  if (!body) throw new Error("Preview document is not available");
  const { default: html2canvas } = await import("html2canvas");
  const view = iframe.contentWindow;
  const canvas = await html2canvas(body, {
    backgroundColor: view ? view.getComputedStyle(body).backgroundColor : "#FFFFFF",
    logging: false,
    scale: Math.min(2, window.devicePixelRatio || 1),
    useCORS: true,
    width: Math.max(body.scrollWidth, iframe.clientWidth),
    height: body.scrollHeight,
    windowWidth: Math.max(body.scrollWidth, iframe.clientWidth),
  });
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Could not create PNG");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
