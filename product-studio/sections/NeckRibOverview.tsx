export function NeckRibOverview({
  color,
  brandName,
  ar,
}: {
  color: string;
  brandName?: string;
  ar: boolean;
}) {
  return (
    <div className="ps-neck-overview">
      {["front", "back"].map((side, i) => (
        <button
          className="ps-neck-piece"
          key={side}
          onClick={() => {
            const input = document.querySelector<HTMLInputElement>(
              "[data-company-name]",
            );
            input?.scrollIntoView({ block: "center", behavior: "smooth" });
            input?.focus();
          }}
          aria-label={
            ar
              ? `تعديل علامة الياقة ${i ? "الخلفية" : "الأمامية"}`
              : `Edit ${side} neck label`
          }
        >
          <span>
            {ar ? `شريط الياقة — ${i ? "خلف" : "أمام"}` : `Neck rib — ${side}`}
          </span>
          <svg viewBox="0 0 240 34" aria-hidden="true">
            <rect
              x={i ? 60 : 42}
              y="10"
              width={i ? 120 : 156}
              height="12"
              rx="2"
              fill={color}
              stroke="#91a78a"
            />
            {Array.from({ length: 32 }, (_, j) => (
              <path
                key={j}
                d={`M${(i ? 62 : 44) + j * (i ? 3.7 : 4.8)} 11v10`}
                stroke="#c5d5ba"
                opacity=".22"
              />
            ))}
          </svg>
          <small>
            {i && brandName
              ? brandName
              : ar
                ? "تفصيل معاينة • اضغط لتعديل العلامة"
                : "Preview detail • edit label"}
          </small>
        </button>
      ))}
    </div>
  );
}
