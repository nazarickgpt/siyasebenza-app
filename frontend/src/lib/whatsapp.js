export const SIYASEBENZA_WHATSAPP = '27653670112';

export function whatsappUrl(message) {
  const text = String(message || '').trim();
  const base = `https://wa.me/${SIYASEBENZA_WHATSAPP}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export const WHATSAPP_QUESTION = 'Hi Siyasebenza, I have a question.';
export const WHATSAPP_CV_ORDER = "Hi, I'd like to order a CV";
