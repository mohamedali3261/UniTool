import React from 'react';
import type { DesignTemplate } from '../../data/templates';

const gradientOf = (from: string, to?: string) =>
  to ? `linear-gradient(135deg, ${from} 0%, ${to} 100%)` : from;

/**
 * A lightweight, faithful mini-render of a template's editable object definitions.
 * Kept shared so the dashboard and editor always preview the same composition.
 */
export const TemplatePreview: React.FC<{ tpl: DesignTemplate }> = ({ tpl }) => {
  const ratio = tpl.baseW / tpl.baseH;
  const stageRatio = 1.48;
  const artWidth = Math.min(0.9, (ratio / stageRatio) * 0.9);
  const artSize: React.CSSProperties = {
    aspectRatio: `${tpl.baseW} / ${tpl.baseH}`,
    width: `${artWidth * 100}%`,
    height: 'auto',
    maxWidth: '90%',
    maxHeight: '90%',
    background: gradientOf(tpl.bg, tpl.bg2),
    containerType: 'inline-size',
  };

  return (
    <div className="dc-template-preview-stage" data-template-preview aria-hidden="true">
      <div className="dc-template-preview-stage__texture" />
      <div
        data-theme-art
        className="dc-template-preview-art relative overflow-hidden rounded-md border border-white/20 shadow-2xl"
        style={artSize}
      >
        {tpl.objects.map((o, i) => {
          const rotate = o.rotation ? ` rotate(${o.rotation}deg)` : '';
          const common: React.CSSProperties = {
            left: `${o.x * 100}%`,
            top: `${o.y * 100}%`,
            transform: `translate(-50%, -50%)${rotate}`,
            opacity: o.opacity ?? 1,
          };

          if (o.type === 'circle') {
            return (
              <div
                key={i}
                className="absolute rounded-full"
                style={{
                  ...common,
                  width: `${(o.size ?? 0.1) * 100}cqw`,
                  height: `${(o.size ?? 0.1) * 100}cqw`,
                  background: gradientOf(o.fill || '#24795E', o.fill2),
                  boxShadow: o.shadow
                    ? `${(o.shadow.offsetX ?? 0) * 100}cqw ${(o.shadow.offsetY ?? 0) * 100}cqw ${o.shadow.blur * 100}cqw ${o.shadow.color}`
                    : undefined,
                }}
              />
            );
          }

          if (o.type === 'rect') {
            return (
              <div
                key={i}
                className="absolute"
                style={{
                  ...common,
                  width: `${(o.w ?? 0.3) * 100}%`,
                  height: `${(o.h ?? 0.05) * 100}%`,
                  background: gradientOf(o.fill || '#24795E', o.fill2),
                  borderRadius: `${(o.rx ?? 0) * 100}cqw`,
                  boxShadow: o.shadow
                    ? `${(o.shadow.offsetX ?? 0) * 100}cqw ${(o.shadow.offsetY ?? 0) * 100}cqw ${o.shadow.blur * 100}cqw ${o.shadow.color}`
                    : undefined,
                }}
              />
            );
          }

          const gradientText = !!o.fill2;
          const textShadow = o.shadow && !gradientText
            ? `${(o.shadow.offsetX ?? 0) * 100}cqw ${(o.shadow.offsetY ?? 0) * 100}cqw ${o.shadow.blur * 100}cqw ${o.shadow.color}`
            : undefined;

          return (
            <div
              key={i}
              className="absolute whitespace-pre-line text-center"
              style={{
                ...common,
                width: `${Math.min(94, (o.w ?? 0.9) * 100)}%`,
                fontFamily: o.fontFamily || 'Cairo, sans-serif',
                fontWeight: (o.fontWeight ?? 700) as React.CSSProperties['fontWeight'],
                fontSize: `max(3px, ${(o.size ?? 0.06) * 100}cqw)`,
                lineHeight: 1.3,
                color: gradientText ? 'transparent' : o.fill || '#FFFFFF',
                backgroundImage: gradientText ? gradientOf(o.fill || '#FFFFFF', o.fill2) : undefined,
                WebkitBackgroundClip: gradientText ? 'text' : undefined,
                backgroundClip: gradientText ? 'text' : undefined,
                textShadow,
              }}
            >
              {o.text ?? ''}
            </div>
          );
        })}
        <span className="dc-template-preview-art__gloss" />
      </div>
    </div>
  );
};
