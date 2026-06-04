import { useEffect } from "react";

const LEGACY_TOAST_SELECTORS = [
  ".fixed.right-4.top-4.z-50",
  '[class~="right-4"][class~="top-4"][class~="z-50"]'
];

const removeLegacyToastPopups = () => {
  for (const selector of LEGACY_TOAST_SELECTORS) {
    document.querySelectorAll(selector).forEach((element) => element.remove());
  }
};

export const PopupSuppressor = () => {
  useEffect(() => {
    removeLegacyToastPopups();

    const observer = new MutationObserver(removeLegacyToastPopups);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, []);

  return null;
};
