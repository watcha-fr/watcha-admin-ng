import { editorMessage } from "./MessageEditor";
import { FileUpload, IMAGE_MARK } from "./supportTickets";

const image = (filename: string): FileUpload => ({ filename, mime_type: "image/png", data: "eA==", size: 1 });

describe("editorMessage", () => {
  it("marks each image in its place and keeps the lines", () => {
    const root = document.createElement("div");
    root.innerHTML =
      'Bonjour,<br>voici&nbsp;:<img data-image="1"><div>la suite</div><div><br></div><div>fin<img data-image="2"></div>' +
      '<img data-image="9"><b>' +
      IMAGE_MARK +
      "</b>";
    const images = new Map([
      ["1", image("a.png")],
      ["2", image("b.png")],
    ]);
    const { text, images: found } = editorMessage(root, images);
    expect(text).toBe(`Bonjour,\nvoici :${IMAGE_MARK}\nla suite\n\nfin${IMAGE_MARK}`);
    expect(found.map(f => [f.filename, f.inline])).toEqual([
      ["a.png", true],
      ["b.png", true],
    ]);
  });
});
