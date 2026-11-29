export function PatternRulers({
  zoom,
  left,
  top,
  ar,
}: {
  zoom: number;
  left: number;
  top: number;
  ar: boolean;
}) {
  const step = (80 * zoom) / 100;
  return (
    <div className="ps-pattern-rulers" aria-hidden="true">
      <span className="ps-ruler-origin">px</span>
      <div className="ps-ruler-x">
        {Array.from({ length: 35 }, (_, i) => (
          <span key={i} style={{ left: 48 + i * step - left }}>
            {i * 80}
          </span>
        ))}
      </div>
      <div className="ps-ruler-y">
        {Array.from({ length: 50 }, (_, i) => (
          <span key={i} style={{ top: 35 + i * step - top }}>
            {i * 80}
          </span>
        ))}
      </div>
      <span className="ps-ruler-note">
        {ar
          ? "إحداثيات اللوحة • ليست مقاسات قص"
          : "Canvas coordinates • not cutting dimensions"}
      </span>
    </div>
  );
}
