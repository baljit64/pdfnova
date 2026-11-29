export const TOOL_WORKFLOWS = {
  "compress-pdf": {
    heading: "Choose a compression mode for your PDF",
    checkLabel: "Check before sending",
    rows: [
      ["A report with selectable text or diagrams", "Lossless", "Search for a phrase and test any links you need. Expect modest savings if the source is already optimized."],
      ["Receipts or forms scanned as images", "Balanced", "Zoom in on amounts, dates, and small print. Try Strong from the original if the file is still too large and the details can tolerate some softening."],
      ["An upload form with a hard size limit", "Target size", "Compare the result size with the form’s limit before uploading. If the tool reports that it missed the target, remove optional pages if the form permits it."],
    ],
    guide: "how-to-reduce-pdf-file-size",
  },
  "pdf-to-word": {
    heading: "Choose settings based on the PDF you have",
    checkLabel: "Check in the Word file",
    rows: [
      ["You can select individual words in a letter or report", "Leave OCR off", "Edit a sentence and check that the paragraph wraps as expected. Review lists and page breaks."],
      ["The page behaves like a single image", "Turn on OCR and select the document language", "Compare names, dates, and amounts against the scan. Digits, punctuation, and faint text can be misread."],
      ["Text is selectable, but the page has columns or tables", "Leave OCR off and use the PDF as a reference", "Read across column breaks and compare table headers, cells, and totals. Rebuild any table whose cells shifted."],
    ],
    guide: "convert-pdf-to-word-without-formatting-problems",
  },
} satisfies Partial<Record<string, {
  heading: string;
  checkLabel: string;
  rows: [string, string, string][];
  guide: string;
}>>;
