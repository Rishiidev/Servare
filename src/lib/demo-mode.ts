/** Build-time flag: the website embeds a separate "demo" build with its own storage that resets on every load. */
export const IS_DEMO = process.env.NEXT_PUBLIC_DEMO === "1";
