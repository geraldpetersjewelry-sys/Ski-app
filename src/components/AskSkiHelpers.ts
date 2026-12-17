export const APP_URLS: Record<string, { mobile: string; web: string }> = {
  instagram: { mobile: "instagram://app", web: "https://www.instagram.com/" },
  whatsapp: { mobile: "whatsapp://", web: "https://web.whatsapp.com/" },
  gemini: { mobile: "https://gemini.google.com/", web: "https://gemini.google.com/" },
  chatgpt: { mobile: "https://chatgpt.com/", web: "https://chatgpt.com/" },
  tiktok: { mobile: "snssdk1233://home", web: "https://www.tiktok.com/" },
  youtube: { mobile: "vnd.youtube://", web: "https://www.youtube.com/" },
  gmail: { mobile: "googlegmail://", web: "https://mail.google.com/" },
  google: { mobile: "google://", web: "https://www.google.com/" },
  messages: { mobile: "sms://", web: "https://message.google.com/" },
  phone: { mobile: "tel://", web: "https://contacts.google.com/" },
};

export function openApp(app: string) {
  const target = APP_URLS[app];
  if (!target) return;
  const isMobile = /iPhone|iPad|Android/i.test(navigator.userAgent);
  if (isMobile && !target.mobile.startsWith("http")) {
    window.location.href = target.mobile;
    setTimeout(() => window.open(target.web, "_blank"), 1200);
  } else {
    window.open(target.web, "_blank");
  }
}
