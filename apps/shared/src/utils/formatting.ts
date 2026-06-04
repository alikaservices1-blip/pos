import { POS_CONSTANTS } from "../constants";

export const formatCurrency = (value: number | string, currency = POS_CONSTANTS.defaultCurrency) =>
  new Intl.NumberFormat(POS_CONSTANTS.locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0
  }).format(Number(value));

export const formatNumber = (value: number | string) =>
  new Intl.NumberFormat(POS_CONSTANTS.locale).format(Number(value));
