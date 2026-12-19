"""Local-only audit for a ZIP exported by PrintFlow. No server or artwork upload."""
import csv
import hashlib
import io
import json
import re
import sys
from pathlib import Path
from zipfile import ZipFile

from pypdf import PdfReader


def expect(value, message):
    if not value:
        raise ValueError(message)


def inspect_job(archive):
    with ZipFile(archive) as z:
        def table(name):
            return list(csv.DictReader(io.StringIO(z.read(name).decode("utf-8-sig"))))

        spec, manifest = table("尺寸表.csv"), table("印前清单.csv")
        files = [k for k in z.namelist() if k.endswith(".pdf")]
        expect(0 < len(spec) == len(manifest) == len(files) <= 100, "文件与清单行数不符")
        expect(sorted(files) == sorted(m["PDF"] for m in manifest), "交付清单不符")
        seen = set()
        reports = []
        for row, entry in zip(spec, manifest):
            code, material = row["编号"], row["材质"]
            name = entry["PDF"]
            expect(code.casefold() not in seen, "重复编号")
            seen.add(code.casefold())
            expect(name.endswith("_" + code + ".pdf") and material == entry["材质"], "编号或材质不符")
            w, h, b = [float(row[c + "mm"]) for c in ("宽", "高", "出血")]
            raw = z.read(name)
            doc = PdfReader(io.BytesIO(raw))
            expect(len(doc.pages) == 1, "不是单页")
            page = doc.pages[0]
            expect(material in doc.metadata.title and code in doc.metadata.title, "PDF 标题信息不符")
            boxes = {}
            for attr, offset in (("trimbox", 10 + b), ("bleedbox", 10), ("mediabox", 0)):
                x0, y0, x1, y1 = [float(v) * 25.4 / 72 for v in getattr(page, attr)]
                want = [offset, offset, 20 + 2 * b + w - offset, 20 + 2 * b + h - offset]
                expect(max(abs(v - q) for v, q in zip([x0,y0,x1,y1], want)) < .001, attr + " 尺寸偏差")
                boxes[attr] = [round(x1-x0,3),round(y1-y0,3)]
            stream = page.get_contents().get_data().decode("ascii")
            marks = stream.count(" l\n")
            expect(marks == 8 and stream.count(" Do") == 2, "裁切线或页眉对象不完整")
            cm = [tuple(map(float,v.split())) for v in re.findall(r"([0-9. ]+) cm", stream)]
            expect(len(cm) == 2 and cm[1][5] > float(page.bleedbox.top)
                   and cm[1][5] + cm[1][3] < float(page.mediabox.top), "页眉没有位于版外")
            im = list(page["/Resources"]["/XObject"].values())[0].get_object()
            density = min(float(im["/Width"]) * 25.4 / (w + 2*b),float(im["/Height"]) * 25.4 / (h + 2*b))
            reports.append(dict(filename=name, code=code, material=material, boxes=boxes,
                               bleed=b, marks=marks, output_ppi=round(density,2), source_limit=entry['有效PPI上限'],
                               check=entry['印前检查'], sha256=hashlib.sha256(raw).hexdigest()))
    return reports


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("python3 audit.py PRINTFLOW.zip")
    print(json.dumps(inspect_job(Path(sys.argv[1])), ensure_ascii=False, indent=2))
