export const defaultBgClassName = "bg-[url(/paper.webp)]";
export const defaultFgHref = "/paper-gradation.webp";

// 帖ごとの背景 Tailwind クラス（差分のみ、未登録は defaultBgClassName）
export const bgClassName: Record<string, string> = {
  // hahakigi: "bg-[url(/textures/...)]",
};

// 帖ごとの前景テクスチャパス（差分のみ、未登録は defaultFgHref）
export const fgHref: Record<string, string> = {
  hahakigi: "/textures/tree.webp",
};
