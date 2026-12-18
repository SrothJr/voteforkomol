"""Read every drawn glyph of an EC voter-list PDF: (page, glyph id, x, y, size, upright?)."""
from pdfminer.pdfinterp import PDFResourceManager, PDFPageInterpreter
from pdfminer.pdfdevice import PDFTextDevice
from pdfminer.pdfpage import PDFPage
from pdfminer.pdffont import PDFCIDFont


class _Recorder(PDFTextDevice):
    def __init__(self, rsrcmgr):
        super().__init__(rsrcmgr)
        self.glyphs = []

    def render_char(self, matrix, font, fontsize, scaling, rise, cid, ncs, graphicstate):
        a, b, c, d, e, f = matrix
        if isinstance(font, PDFCIDFont):  # the Bangla font; Helvetica draws nothing we need
            # upright = normal text; the diagonal watermark is rotated (b != 0)
            self.glyphs.append((cid, round(e, 2), round(f + rise, 2), round(abs(d) * fontsize, 2), abs(b) < 1e-3))
        return font.char_width(cid) * fontsize * scaling


def pages(path):
    """Yield (page_no, [ (gid, x, y, size, upright), ... ]) in content-stream order."""
    rm = PDFResourceManager()
    dev = _Recorder(rm)
    interp = PDFPageInterpreter(rm, dev)
    with open(path, "rb") as fh:
        for no, page in enumerate(PDFPage.get_pages(fh), 1):
            dev.glyphs = []
            interp.process_page(page)
            yield no, dev.glyphs
