// Vercel functions do not ship LibreOffice. The Next.js config exposes this
// build-time flag to both the server-rendered catalog and the browser.
export const officePdfAvailable = process.env.NEXT_PUBLIC_OFFICE_PDF_AVAILABLE === undefined
  ? process.env.VERCEL !== "1" || Boolean(process.env.OFFICE_PDF_ORIGIN)
  : process.env.NEXT_PUBLIC_OFFICE_PDF_AVAILABLE === "true";
