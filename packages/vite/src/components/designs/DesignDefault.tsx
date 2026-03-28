import { clsx } from "clsx";
import type { RGS } from "core/genjiko";
import { GenjikoTextured } from "../GenjikoTextured";
import { bgClassName, defaultBgClassName, fgHref, defaultFgHref } from "../../lib/design-themes";

type Props = {
  id: string;
  rgs: RGS;
  levels: number[];
  selectedIndex: number;
};

export const DesignDefault = ({ id, rgs, levels, selectedIndex }: Props) => (
  <>
    <div
      key={`bg-${selectedIndex}`}
      className={clsx(
        "absolute -inset-6 bg-[length:auto_100%] bg-repeat-x bg-center animate-bg-reveal",
        bgClassName[id] ?? defaultBgClassName,
      )}
    />
    <div className="relative h-full flex items-center justify-center p-8">
      <GenjikoTextured
        key={selectedIndex}
        rgs={rgs}
        levels={levels}
        textureHref={fgHref[id] ?? defaultFgHref}
        className="max-h-full max-w-full w-auto h-full animate-reveal"
      />
    </div>
  </>
);
