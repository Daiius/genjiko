import { clsx } from "clsx";
import type { RGS } from "core/genjiko";
import { bgClassName, defaultBgClassName } from "../../lib/design-themes";
import { genjikoShapeDataUri } from "../../lib/genjiko-mask";

type Props = {
  id: string;
  rgs: RGS;
  levels: number[];
  selectedIndex: number;
};

// 空蝉：背景テクスチャを図柄の形でくり抜き、body 背景が透けて見える表現
export const DesignUtsusemi = ({ id, rgs, levels, selectedIndex }: Props) => {
  const shapeUri = genjikoShapeDataUri(rgs, levels);

  return (
    <div
      key={`bg-${selectedIndex}`}
      className={clsx(
        "absolute inset-0 p-8 bg-[length:auto_100%] bg-repeat-x bg-center animate-bg-reveal mask-cutout",
        bgClassName[id] ?? defaultBgClassName,
      )}
      style={{
        maskImage: `${shapeUri}, linear-gradient(black, black)`,
      }}
    />
  );
};
