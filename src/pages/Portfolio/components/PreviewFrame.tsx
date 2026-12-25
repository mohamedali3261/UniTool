import type { CSSProperties, RefObject } from "react";

interface PreviewFrameProps {
  document: string;
  title: string;
  width: number;
  label: string;
  frameRef?: RefObject<HTMLIFrameElement | null>;
  onLoad?: () => void;
}

export function PreviewFrame({ document, title, width, label, frameRef, onLoad }: PreviewFrameProps) {
  return <div className="preview-frame">
    <div className="preview-frame-label"><span>{label}</span><span dir="ltr">{width}px</span></div>
    <div className="preview-frame-viewport" style={{ "--preview-width": `${width}px` } as CSSProperties}>
      <iframe ref={frameRef} srcDoc={document} title={title} sandbox="allow-scripts allow-same-origin allow-forms" onLoad={onLoad} loading="eager" />
    </div>
  </div>;
}
