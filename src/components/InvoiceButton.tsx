import { invoiceDownloadName, invoiceHref } from '../domain/order';

/** Настоящая ссылка на файл: работает без JS, с атрибутом download браузер сохраняет PDF. */
export function InvoiceButton({ variant = 'primary' }: { variant?: 'primary' | 'secondary' }) {
  return (
    <a className={`btn btn--${variant}`} href={invoiceHref} download={invoiceDownloadName}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 3v12m0 0-5-5m5 5 5-5M4 19h16" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Скачать счёт, PDF
    </a>
  );
}
