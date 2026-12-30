import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind class names safely without class collisions.
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

