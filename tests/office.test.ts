import test from "node:test";
import assert from "node:assert/strict";
import { strToU8, zipSync } from "fflate";
import { readOffice, xmlText } from "../lib/lesson/office.ts";

const zip = (files: Record<string, string>) => zipSync(Object.fromEntries(Object.entries(files).map(([n, t]) => [n, strToU8(t)])));
const p = (t: string, x = "w") => `<${x}:p><${x}:r><${x}:t>${t}</${x}:t></${x}:r></${x}:p>`;

test("reads Word text, split words, symbols and table rows", () => {
  const xml = `<w:p><w:r><w:t>Osmo</w:t></w:r><w:r><w:t xml:space="preserve">sis moves</w:t><w:tab/><w:t>H&#8322;O &amp; salt</w:t></w:r></w:p>
    <w:tbl><w:tblPr/><w:tr w:x="1"><w:tc>${p("Nucleus")}</w:tc><w:tc>${p("Holds")}${p("DNA")}</w:tc></w:tr></w:tbl><mc:Fallback>${p("twice")}</mc:Fallback>`;
  const read = readOffice(zip({ "word/document.xml": xml, "word/footnotes.xml": p("Note"), "word/media/image1.png": "x" }));
  assert.equal(read.text, "Osmosis moves H₂O & salt\nNucleus | Holds DNA\nNote");
  assert.equal(read.pictures.length, 1);
});
test("reads slides in show order, with speaker notes and without slide numbers", () => {
  const { text } = readOffice(zip({
    "ppt/presentation.xml": '<p:sldIdLst><p:sldId id="256" r:id="rId9"/><p:sldId id="257" r:id="rId2"/></p:sldIdLst>',
    "ppt/_rels/presentation.xml.rels": '<Relationship Id="rId2" Target="slides/slide1.xml"/><Relationship Target="slides/slide2.xml" Id="rId9"/>',
    "ppt/slides/slide1.xml": p("Second", "a"), "ppt/slides/slide2.xml": p("First", "a"),
    "ppt/slides/_rels/slide2.xml.rels": '<Relationship Id="rId1" Target="../notesSlides/notesSlide7.xml"/>',
    "ppt/notesSlides/notesSlide7.xml": `${p("Say this", "a")}<a:p><a:fld type="slidenum"><a:t>1</a:t></a:fld></a:p>`,
  }));
  assert.equal(text, "First\nSay this\n\nSecond");
});
test("refuses other files", () => {
  assert.throws(() => readOffice(zip({ "xl/workbook.xml": "x" })));
  assert.throws(() => readOffice(strToU8("not a zip")));
  assert.equal(xmlText(""), "");
});
