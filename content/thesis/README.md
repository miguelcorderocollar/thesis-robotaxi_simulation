# Thesis content (Markdown)

Markdown conversion of the published master's thesis *Tesla's Robotaxi network: A quantitative analysis of adoption, economic impact, and implications* (TUM School of Management, submitted 04.12.2021). Source: `https://miguelcorderocollar.com/documents/Tesla%20Robotaxi%20-%20Master%20Thesis.pdf` (120 PDF pages, A4, Word export). Tracked in #9.

This directory is the content source for a future thesis reader page. Nothing here is wired into the site.

## Files

| File | Content | Source PDF pages |
| --- | --- | --- |
| `00-abstract.md` | Abstract | 3 |
| `01-introduction.md` | 1 Introduction | 13-14 |
| `02-aim-objectives-limitations.md` | 2 Aim, objectives, and limitations | 15-18 |
| `03-background.md` | 3 Background (Tables 1-6, Figures 1-7) | 19-40 |
| `04-autonomous-technology-implications.md` | 4 Autonomous technology and ride-sharing implications (Figures 8-10) | 41-55 |
| `05-adoption-economic-impact-model.md` | 5 Adoption and economic impact model (Tables 7-12, Figures 11-28) | 55-86 |
| `06-conclusions.md` | 6 Conclusions | 87-89 |
| `references.md` | References | 90-104 |
| `appendix.md` | Appendix A (California DMV disengagement tables), Appendix B (Monte-Carlo code) | 105-118 |
| `figures/` | 28 PNG figures, named `fig-<chapter>-<figure number>.png` | |

Each file has front matter: `title`, `chapter` (number, or `null`), `slug`, `sourcePages` (PDF page range).

Not converted: title page, table of contents, list of figures, list of tables (navigation, not thesis text), and the declaration of authorship (PDF pp. 119-120). The declaration contains the matriculation number and a signature block, so it was left out on purpose; add it if you want it in the reader.

## Method

1. **Text.** `pdftotext` (raw mode) per page, then a script (outside the repo) that:
   - removes the printed folio (page number) and roman numerals on front-matter pages;
   - joins hard-wrapped lines into paragraphs; a paragraph continues across a page break unless the previous page ends with sentence punctuation;
   - turns the `•` glyph into Markdown `-` list items;
   - rejoins URLs that wrap across lines, and hyphenated words split at a line end (`well-` / `being`, in the references).
   The thesis has no hyphenation at line ends apart from those cases.
2. **Structure.** Headings follow the thesis numbering (`#` chapter, `##` section, `###` subsection). Bold labels were used where the PDF has run-in labels (e.g. "Car production", "Discontinued cars").
3. **Tables.** Written by hand from the PDF text and checked against the rendered pages. Where the PDF has no header row, the header cells are left empty.
4. **Equations.** Chapter 5 Word equations are rewritten as LaTeX display math from the rendered pages (`$$ ... $$`). The text of each equation is as printed in the thesis, including the typos noted below.
5. **Figures.** `pdftohtml -xml` gives the positions of the embedded images and the caption lines. Images were grouped with the caption that follows them. Each figure was cropped from a 200 dpi render of its PDF page with ImageMagick (figures that run over two pages are stacked). Each PNG was reduced to a 128-colour palette and capped at 1600 px wide. Captions are kept as the image's alt text, `![Figure N: caption](figures/fig-…png)`, at the position where the caption appears in the PDF.
6. **References.** Rebuilt from `pdftotext -layout`, which keeps each entry's hanging indent, so one entry per paragraph.
7. **Appendix A.** The two halves of each year's table (side by side in the PDF) are combined into one 8-column table. The header repeats for the right half.
8. **Appendix B.** Code from the layout text, one fenced block per section, with the section names as `####` headings. Lines wrapped by the PDF's margin are kept as they wrap in the PDF.

### Verification

For each file, the words of the Markdown (markup removed) were compared with the words of the PDF page range, in order, with `difflib`:

- Abstract, Introduction, Aim, Conclusions: no differences.
- Background, Autonomous technology: no differences in running text. The only differences are the figure captions (kept in alt text) and the table separator rows.
- Adoption: the differences are in the equations (now LaTeX), the bold labels, and the tables (cell order in the PDF text is not row-by-row, so cells were matched as a set).
- References and Appendix: the differences come from the PDF's text order (table cells and wrapped URLs), not from lost words. The Markdown follows the page layout.

Paragraph breaks were checked against the PDF line geometry (`pdftotext -bbox-layout`: a short last line followed by a wider line gap), and match in chapters 1-6.

Tables 7-9 and Appendix A were also checked against rendered page images. Tables 1-6 and 10-12 were read from the layout text.

## Figures

- 28 of 28 extracted. None missing.
- Figures 23 and 28 run over two PDF pages (stacked into one image). Figure 27 uses images from two pages too.
- Source of each figure: the chart image in the PDF, cropped from the rendered page. Charts with a transparent background (SMask) are rendered with their background as in the PDF.

## Edits

No wording was changed. The following were not edits to the text but changes of form:

- Table 7: the PDF header has a two-level heading ("Probability Distribution" over "Number / By year / By area"). The Markdown header spells this out as `Probability Distribution: Number`, `…: By year`, `…: By area`.
- Table headers added where the PDF has none (Tables 2, 4, 5, 8-12 use empty header cells).
- Run-in labels in Chapter 5 promoted to bold lines (e.g. **Car production**).
- Equations and the one Python snippet on PDF p. 64 (Chapter 5, "Car production") written as LaTeX and a code block.
- Figure captions moved into the image alt text (see Method, 5).
- Currency dollar signs in running text are escaped (`\$`) so a math plugin does not read two amounts in one paragraph as inline math. They render as `$`.
- Typos: none corrected (see below).

## Known issues

**Source issues kept as written** (not corrected, per the text-unchanged rule):

- Figure cross-references in Chapter 4 are one number lower than the captions. "as depicted in Figure 7" (the fatality trend) is Figure 8 in the captions. "Figure 8" (the Tesla ecosystem) is Figure 9, and "Figure 9" (lifecycle emissions) is Figure 10.
- The List of tables numbers Tables 8-13 as one higher than the body (body: Table 7 variables, 8 general inputs, 9 deployment dates, 10 production growth, 11 area distribution, 12 production history). The body numbering is used here.
- Duplicate section numbers, kept as printed: `4.3.4` (Time savings and Employment; the list of contents shows the same), `5.4.5` (Robotaxi miles per year and Robotaxi miles as percentage of VMT), `5.4.10` (Cars displaced by Robotaxis and Potential time savings).
- Equation and variable typos, kept as printed: `Producion` (Chapter 5, the discontinued-cars equation), `Cummulative` (Robotaxies in the network), `ocupacy` (%ocupacy), `Polution` (Savings Polution USA), `Robotaxies` (for Robotaxis), and the missing `]` after `'USA'` in the Robotaxies in the network equation (PDF p. 68).
- Text typos and grammar left as written, e.g. "The Robotaxi network is Tesla's approach for autonomous ride-hailing has been analysed" (Abstract), "that this master thesis want to achieve" (Chapter 1-2 objectives), "Robo-Taxi" (Chapter 3). The thesis reads as printed.
- A space before a comma after citations in one place (Chapter 4, "Heinrichs (2016) ,") is kept as printed.

**Conversion limitations:**

- Chapter 5 equations are a transcription of the rendered page. They were checked by eye, not against the Word source, so a second look is worth doing on the fractions and subscripts.
- The Appendix A numbers were read from the rendered page at 130 dpi. Please spot-check them against the PDF.
- Appendix B: lines the PDF wraps at the margin (e.g. `table['Max'][area])` on its own line) are kept as wrapped, so the code is not runnable as printed in the reader. Re-joining needs the original source.
- Captions are alt text only, so a reader that does not show alt text will not show them. Add a visible caption if the reader needs one.
