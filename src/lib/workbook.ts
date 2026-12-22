import { crc32, deflateRawSync } from "node:zlib";
function zip(entries: Record<string, string>) {
  const blocks: Buffer[] = [],
    dir: Buffer[] = [];
  let off = 0;
  for (const [name, xml] of Object.entries(entries)) {
    const filename = Buffer.from(name),
      raw = Buffer.from(xml),
      data = deflateRawSync(raw),
      h = Buffer.alloc(30),
      c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(8, 8);
    h.writeUInt16LE(33, 12);
    h.writeUInt32LE(crc32(raw), 14);
    h.writeUInt32LE(data.length, 18);
    h.writeUInt32LE(raw.length, 22);
    h.writeUInt16LE(filename.length, 26);
    c.writeUInt32LE(0x02014b50);
    c.writeUInt16LE(20, 4);
    h.copy(c, 6, 4);
    c.writeUInt32LE(off, 42);
    blocks.push(h, filename, data);
    dir.push(c, filename);
    off += 30 + filename.length + data.length;
  }
  const central = Buffer.concat(dir),
    end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(dir.length / 2, 8);
  end.writeUInt16LE(dir.length / 2, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(off, 16);
  return new Uint8Array(Buffer.concat([...blocks, central, end]));
}
export function workbook(data: unknown[][]) {
  const ns = "http://schemas.openxmlformats.org/",
    rel = ns + "officeDocument/2006/relationships",
    main = ns + "spreadsheetml/2006/main";
  const links = (type: string, to: string) =>
    '<Relationships xmlns="' +
    ns +
    'package/2006/relationships"><Relationship Id="rId1" Type="' +
    rel +
    "/" +
    type +
    '" Target="' +
    to +
    '"/></Relationships>';
  const escape = (v: unknown) =>
    String(v ?? "")
      .replace(/[\x00-\x1f]/g, " ")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const body = data
    .map(
      (row, i) =>
        '<row r="' +
        (i + 1) +
        '">' +
        row
          .map((x) =>
            typeof x === "number"
              ? "<c><v>" + x + "</v></c>"
              : '<c t="inlineStr"><is><t>' + escape(x) + "</t></is></c>",
          )
          .join("") +
        "</row>",
    )
    .join("");
  return zip({
    "[Content_Types].xml":
      '<Types xmlns="' +
      ns +
      'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    "_rels/.rels": links("officeDocument", "xl/workbook.xml"),
    "xl/_rels/workbook.xml.rels": links("worksheet", "worksheets/sheet1.xml"),
    "xl/workbook.xml":
      '<workbook xmlns="' +
      main +
      '" xmlns:r="' +
      rel +
      '"><sheets><sheet name="StreamersPoint" sheetId="1" r:id="rId1"/></sheets></workbook>',
    "xl/worksheets/sheet1.xml":
      '<worksheet xmlns="' +
      main +
      '"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="15" width="24" customWidth="1"/></cols><sheetData>' +
      body +
      '</sheetData><autoFilter ref="A1:' +
      String.fromCharCode(64 + data[0].length) +
      data.length +
      '"/></worksheet>',
  });
}
