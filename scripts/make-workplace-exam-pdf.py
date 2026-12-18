"""
Makes the free printable workplace examination record on minemuster.com/workplace-exam.

    python3 scripts/make-workplace-exam-pdf.py

Writes site/forms/minemuster-workplace-exam-56-18002.pdf: two US Letter pages, in the standard
Helvetica fonts (nothing is packed into the file).

  Page 1  the record a competent person fills in each shift, with a box for every item 30 CFR
          56.18002(b) and (c) asks the record to hold: who examined, the date, every area examined,
          each condition found, and the date each was corrected.
  Page 2  what the rule asks, in plain words, the steps for a condition that may be an imminent
          danger, and a reminder list of places examiners commonly look (not the rule's own list).

What the rule says is checked against the regulation text (eCFR, 30 CFR 56.18002, last amended
84 FR 51401, Sept. 30, 2019). Change those words only against the regulation itself. Needs
reportlab and Pillow.
"""

import io
import os
import sys

from PIL import Image
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'site', 'forms', 'minemuster-workplace-exam-56-18002.pdf')
LOGO = os.path.join(ROOT, 'site', 'brand', 'minemuster-logo-800.webp')

INK = (0x11 / 255, 0x13 / 255, 0x16 / 255)
INK_2 = (0x43 / 255, 0x49 / 255, 0x50 / 255)
RULE = (0xC4 / 255, 0xC9 / 255, 0xCF / 255)
YELLOW = (1, 0xC4 / 255, 0)

W, H = letter
M = 36  # half-inch margins

ROWS = 11  # areas on page 1


def logo_reader():
    """The lockup, silver on black, as a PNG in memory (reportlab reads no WebP)."""
    img = Image.open(LOGO).convert('RGB')
    img = img.resize((360, round(img.height * 360 / img.width)), Image.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format='PNG', optimize=True)
    buf.seek(0)
    return ImageReader(buf), img.width, img.height


def wrap(c, text, font, size, width):
    """Splits text into lines that fit width at the given font."""
    lines, line = [], ''
    for word in text.split():
        trial = f'{line} {word}'.strip()
        if c.stringWidth(trial, font, size) <= width:
            line = trial
        else:
            if line:
                lines.append(line)
            line = word
    if line:
        lines.append(line)
    return lines


def para(c, x, y, text, width, font='Helvetica', size=9.5, lead=12.5, color=INK):
    c.setFillColorRGB(*color)
    c.setFont(font, size)
    for line in wrap(c, text, font, size, width):
        c.drawString(x, y, line)
        y -= lead
    return y


def header(c, logo, title, sub):
    """Black band with the logo, the form's title on the left."""
    band = 58
    c.setFillColorRGB(0, 0, 0)
    c.rect(0, H - band, W, band, stroke=0, fill=1)
    c.setFillColorRGB(*YELLOW)
    c.rect(0, H - band - 4, W, 4, stroke=0, fill=1)
    reader, lw, lh = logo
    h = 40
    w = lw * h / lh
    c.drawImage(reader, W - M - w, H - band + (band - h) / 2, w, h)
    c.setFillColorRGB(1, 1, 1)
    c.setFont('Helvetica-Bold', 17)
    c.drawString(M, H - 27, title)
    c.setFillColorRGB(0.81, 0.83, 0.85)
    c.setFont('Helvetica', 9.5)
    c.drawString(M, H - 43, sub)
    return H - band - 4


def footer(c, page):
    c.setStrokeColorRGB(*RULE)
    c.setLineWidth(0.75)
    c.line(M, 40, W - M, 40)
    c.setFillColorRGB(*INK_2)
    c.setFont('Helvetica', 7.5)
    c.drawString(M, 28, 'Free to print and copy. A plain-words aid, not legal advice: the text of 30 CFR 56.18002 governs. '
                        'Do this exam on a phone: minemuster.com')
    c.drawRightString(W - M, 28, f'Page {page} of 2')


def field(c, x, y, w, label, h=30):
    """A labelled box to write in."""
    c.setStrokeColorRGB(*INK)
    c.setLineWidth(1)
    c.rect(x, y - h, w, h, stroke=1, fill=0)
    c.setFillColorRGB(*INK_2)
    c.setFont('Helvetica-Bold', 7)
    c.drawString(x + 4, y - 10, label.upper())


def page_one(c, logo):
    top = header(c, logo, 'Workplace Examination Record',
                 'Surface metal and nonmetal mines  ·  30 CFR 56.18002  ·  one sheet per shift')
    y = top - 14
    full = W - 2 * M

    # Who, when, where. The rule's (b): the examiner's name and the date.
    gap = 8
    col = (full - 2 * gap) / 3
    field(c, M, y, col, 'Mine name')
    field(c, M + col + gap, y, col, 'MSHA mine ID')
    field(c, M + 2 * (col + gap), y, col, 'Date of examination')
    y -= 30 + gap
    field(c, M, y, col * 2 + gap, 'Examined by (competent person designated by the operator)')
    c.setFont('Helvetica', 8)
    c.setFillColorRGB(*INK)
    sx = M + 2 * (col + gap)
    field(c, sx, y, col, 'Shift')
    c.setFont('Helvetica', 8.5)
    opts = ['Day', 'Swing', 'Night', '______']
    ox = sx + 6
    for o in opts:
        c.rect(ox, y - 25, 7, 7, stroke=1, fill=0)
        c.drawString(ox + 10, y - 24.5, o)
        ox += 10 + c.stringWidth(o, 'Helvetica', 8.5) + 10
    y -= 30 + 14

    # The areas: every working place examined, before miners begin work there.
    cols = [
        ('Area or working place examined', 0.19),
        ('Time examined', 0.08),
        ('Condition found that may adversely affect safety or health (write "None" if none)', 0.27),
        ('Imminent danger?', 0.075),
        ('Miners in the area told (who, when)', 0.14),
        ('Corrective action started', 0.135),
        ('Date corrected', 0.11),
    ]
    head_h = 34
    row_h = (y - head_h - 132) / ROWS
    c.setFillColorRGB(*INK)
    c.rect(M, y - head_h, full, head_h, stroke=0, fill=1)
    x = M
    widths = [full * f for _, f in cols]
    c.setFillColorRGB(1, 1, 1)
    for (label, _), w in zip(cols, widths):
        ly = y - 11
        for line in wrap(c, label, 'Helvetica-Bold', 7, w - 8)[:3]:
            c.setFont('Helvetica-Bold', 7)
            c.drawString(x + 4, ly, line)
            ly -= 8.5
        x += w
    c.setStrokeColorRGB(*INK)
    c.setLineWidth(1)
    table_top = y - head_h
    table_bottom = table_top - row_h * ROWS
    c.rect(M, table_bottom, full, table_top - table_bottom + head_h, stroke=1, fill=0)
    c.setLineWidth(0.6)
    for r in range(1, ROWS):
        ry = table_top - r * row_h
        c.line(M, ry, M + full, ry)
    x = M
    for w in widths[:-1]:
        x += w
        c.line(x, table_top + head_h, x, table_bottom)
    # Y / N boxes in the imminent danger column.
    ix = M + sum(widths[:3])
    c.setFont('Helvetica', 7.5)
    c.setFillColorRGB(*INK)
    for r in range(ROWS):
        ry = table_top - r * row_h - row_h / 2 - 3
        c.rect(ix + 5, ry, 6.5, 6.5, stroke=1, fill=0)
        c.drawString(ix + 13.5, ry + 0.5, 'Y')
        c.rect(ix + 23, ry, 6.5, 6.5, stroke=1, fill=0)
        c.drawString(ix + 31.5, ry + 0.5, 'N')

    # Sign-off: the record is made before the end of the shift.
    y = table_bottom - 12
    half = (full - gap) / 2
    field(c, M, y, half, 'Examiner signature', h=34)
    field(c, M + half + gap, y, half, 'Record completed (date and time, before the end of the shift)', h=34)
    y -= 34 + 12
    y = para(c, M, y,
             'Any condition that may present an imminent danger: tell the operator at once. Everyone is withdrawn from the '
             'affected area, except persons referred to in section 104(c) of the Federal Mine Safety and Health Act of 1977, '
             'until the danger is abated. Keep this record for at least one year. Show it to MSHA and the miners\' '
             'representatives on request, and give them a copy if they ask.',
             full, size=8, lead=10.5, color=INK_2)
    footer(c, 1)


def page_two(c, logo):
    top = header(c, logo, 'What 56.18002 asks for, in plain words',
                 'Read with the regulation itself: ecfr.gov, Title 30, Part 56, section 56.18002')
    y = top - 26
    full = W - 2 * M

    rules = [
        ('(a) The exam',
         'A competent person designated by the operator examines each working place at least once each shift, before miners '
         'begin work in that place, for conditions that may adversely affect safety or health.'),
        ('(a)(1) Tell and start fixing',
         'The operator promptly notifies the miners in any affected area of a condition found, and promptly starts to correct it.'),
        ('(a)(2) Imminent danger',
         'A condition that may present an imminent danger is brought to the operator\'s attention immediately. The operator '
         'withdraws everyone from the affected area, except persons referred to in section 104(c) of the Mine Act, until the '
         'danger is abated.'),
        ('(b) The record',
         'Made before the end of each shift. It holds the name of the person who examined, the date, every area examined, and '
         'a description of each condition found that may adversely affect safety or health.'),
        ('(c) Date corrected',
         'When a condition is corrected, the record includes, or is added to with, the date it was corrected.'),
        ('(d) Keep it',
         'At least one year. Available for inspection by MSHA and the miners\' representatives, with a copy on request.'),
    ]
    label_w = 146
    for label, text in rules:
        c.setFillColorRGB(*INK)
        c.setFont('Helvetica-Bold', 10)
        c.drawString(M, y, label)
        ny = para(c, M + label_w, y, text, full - label_w, size=9.5, lead=12.5)
        y = ny - 8
        c.setStrokeColorRGB(*RULE)
        c.setLineWidth(0.6)
        c.line(M, y + 4, W - M, y + 4)
        y -= 8

    y -= 6
    c.setFillColorRGB(*INK)
    c.setFont('Helvetica-Bold', 12)
    c.drawString(M, y, 'Places examiners commonly look')
    y -= 14
    y = para(c, M, y, 'A reminder to walk through, not the rule\'s own list and not every hazard. The rule asks for any '
                      'condition that may adversely affect safety or health.', full, size=8.5, lead=11, color=INK_2)
    y -= 6
    prompts = [
        'Ground conditions: highwalls, faces, banks and stockpiles',
        'Haul roads and ramps: berms, edges, grade, dust and traffic',
        'Walkways, stairs, ladders and handrails',
        'Guards on moving machine parts: belts, pulleys, shafts',
        'Electrical: cords, boxes, covers, lockout points',
        'Housekeeping: spills, buildup, tripping hazards',
        'Conveyors: pull cords, guards, crossovers, spillage',
        'Fire extinguishers in place and charged',
        'Mobile equipment areas and parking',
        'Lighting, signs and barricades at hazards',
        'Water, ice, mud and footing',
        'Anything new since the last shift',
    ]
    colw = (full - 16) / 2
    half = (len(prompts) + 1) // 2
    for i, p in enumerate(prompts):
        cx = M + (0 if i < half else colw + 16)
        cy = y - (i % half) * 17
        c.setStrokeColorRGB(*INK)
        c.setLineWidth(1)
        c.rect(cx, cy - 1.5, 8, 8, stroke=1, fill=0)
        c.setFillColorRGB(*INK)
        c.setFont('Helvetica', 9.5)
        c.drawString(cx + 14, cy, p)
    y -= half * 17 + 14

    # The ask: a yellow-ruled box for MineMuster.
    box_h = 74
    c.setFillColorRGB(0, 0, 0)
    c.rect(M, y - box_h, full, box_h, stroke=0, fill=1)
    c.setFillColorRGB(*YELLOW)
    c.rect(M, y - box_h, 6, box_h, stroke=0, fill=1)
    c.setFillColorRGB(1, 1, 1)
    c.setFont('Helvetica-Bold', 13)
    c.drawString(M + 18, y - 22, 'Do this exam on a phone, with no signal needed')
    para(c, M + 18, y - 38,
         'MineMuster keeps each work area\'s exam sheet on the crew\'s phones, sends a condition to the shop as a maintenance '
         'request, and keeps it open until the date it was fixed is recorded. 14 days free at minemuster.com.',
         full - 36, size=9, lead=11.5, color=(0.81, 0.83, 0.85))
    footer(c, 2)


def main():
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    c = canvas.Canvas(OUT, pagesize=letter, pageCompression=1, invariant=1)
    c.setTitle('Workplace Examination Record (30 CFR 56.18002)')
    c.setAuthor('MineMuster')
    c.setSubject('A free printable record for the examination of working places at surface metal and nonmetal mines')
    c.setKeywords('MSHA, 30 CFR 56.18002, workplace examination, examination of working places, surface mine')
    logo = logo_reader()
    page_one(c, logo)
    c.showPage()
    page_two(c, logo)
    c.showPage()
    c.save()
    print(f'Wrote {os.path.relpath(OUT, ROOT)} ({os.path.getsize(OUT):,} bytes)')


if __name__ == '__main__':
    sys.exit(main())
