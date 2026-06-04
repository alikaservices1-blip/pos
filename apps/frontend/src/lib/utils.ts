import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export { formatCurrency, formatNumber } from "@pos/shared";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
