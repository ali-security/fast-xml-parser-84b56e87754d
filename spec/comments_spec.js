
import {XMLParser, XMLBuilder, XMLValidator} from "../src/fxp.js";

describe("Comments", function() {

  it("should parse comment and build them back", function() {
    const XMLdata = `
    <!--Students grades are uploaded by months-->
    <class_list>
       <student>
         <!--Student details-->
         <!--A second comment-->
         <!-- A third comment -->
         <name>Tanmay</name>
         <!-->> ISO DICTIONARY TYPES <<-->
         <grade>A</grade>
       </student>
    </class_list>`;

      const options = {
        ignoreAttributes: false,
        format: true,
        commentPropName: "#comment",
        preserveOrder: true
      };
      const parser = new XMLParser(options);
      let result = parser.parse(XMLdata);
      // console.log(JSON.stringify(result, null,4));

      const builder = new XMLBuilder(options);
      const output = builder.build(result);
    //   console.log(output);
      expect(output.replace(/\s+/g, "")).toEqual(XMLdata.replace(/\s+/g, ""));
});
  
it("should build XML with Comments without parseOrder", function() {
  const input = {
      "any_name": {
          "person": {
              "phone": [
                  122233344550,
                  122233344551,
                  ""
              ],
              "name":  [
                  `<some>Jack</some>Jack`,
                  `<some>Mohan</some>`
              ],
              "blank": "",
              "another": {
                "phone":  "1245789",
              }
          }
      }
  };
  const expected = `
  <any_name>
    <person>
      <!--122233344550-->
      <!--122233344551-->
      <!---->
      <name><some>Jack</some>Jack</name>
      <name><some>Mohan</some></name>
      <blank></blank>
      <another>
        <!--1245789-->
      </another>
    </person>
  </any_name>`;
  
  const options = {
      processEntities:false,
      format: true,
      ignoreAttributes: false,
      commentPropName: "phone"
  };

  const builder = new XMLBuilder(options);
  const xmlOutput = builder.build(input);
  // console.log(xmlOutput);
  expect(xmlOutput.replace(/\s+/g, "")).toEqual(expected.replace(/\s+/g, ""));
});

it("should neutralize comment delimiters when building so a value cannot break out (GHSA-gh4j-gqv2-49f6)", function() {
  const payload = "a--><script>alert(1)</script><!--b";
  const stripComments = (s) => s.replace(/<!--[\s\S]*?-->/g, "");

  const out1 = new XMLBuilder({ commentPropName: "#comment", format: false })
    .build({ note: { "#comment": payload } });
  expect(XMLValidator.validate("<r>" + out1 + "</r>")).toBe(true);
  expect(stripComments(out1)).not.toContain("<script>");

  const out2 = new XMLBuilder({ preserveOrder: true, commentPropName: "#comment", format: false })
    .build([{ "#comment": [{ "#text": payload }] }]);
  expect(XMLValidator.validate("<r>" + out2 + "</r>")).toBe(true);
  expect(stripComments(out2)).not.toContain("<script>");
});

it("should neutralize runs of dashes and a trailing dash in comments for both builders (GHSA-gh4j-gqv2-49f6)", function() {
  const payload = "x--->y<!---z-";

  const out1 = new XMLBuilder({ commentPropName: "#comment", format: true })
    .build({ note: { "#comment": payload } });
  expect(out1).toContain("<!--x- - ->y<!- - -z- -->");
  expect(XMLValidator.validate(out1)).toBe(true);

  const out2 = new XMLBuilder({ preserveOrder: true, commentPropName: "#comment", format: true })
    .build([{ note: [{ "#comment": [{ "#text": payload }] }] }]);
  expect(out2).toContain("<!--x- - ->y<!- - -z- -->");
  expect(XMLValidator.validate(out2)).toBe(true);

  const out3 = new XMLBuilder({ commentPropName: "#comment" })
    .build({ note: { "#comment": ["ok", "a--><script>alert(1)</script><!--b"] } });
  expect(out3).toEqual("<note><!--ok--><!--a- -><script>alert(1)</script><!- -b--></note>");
});

it("should not allow a comment to inject elements into a SOAP body (GHSA-gh4j-gqv2-49f6)", function() {
  const payload = "--></soap:Body><soap:Body><Action>deleteAll</Action></soap:Body><!--";
  const out = new XMLBuilder({ commentPropName: "#comment" }).build({
    "soap:Envelope": {
      "soap:Body": {
        "#comment": payload,
        "GetUser": { "id": "1" }
      }
    }
  });
  expect(XMLValidator.validate(out)).toBe(true);
  const parsed = new XMLParser().parse(out);
  expect(JSON.stringify(parsed)).not.toContain("deleteAll");
  expect(parsed["soap:Envelope"]["soap:Body"].Action).toBeUndefined();
  expect(parsed["soap:Envelope"]["soap:Body"].GetUser).toEqual({ id: 1 });
});

it("should neutralize comment delimiters when the comment content is built from nested nodes (GHSA-gh4j-gqv2-49f6)", function() {
  const stripComments = (s) => s.replace(/<!--[\s\S]*?-->/g, "");

  const out1 = new XMLBuilder({ commentPropName: "#comment", processEntities: false })
    .build({ note: { "#comment": { "#text": "x-->", "script": "alert(1)" } } });
  expect(XMLValidator.validate("<r>" + out1 + "</r>")).toBe(true);
  expect(stripComments(out1)).not.toContain("<script>");

  const out2 = new XMLBuilder({ commentPropName: "#comment", processEntities: false, oneListGroup: true })
    .build({ note: { "#comment": ["x-->", "<script>alert(1)</script>"] } });
  expect(XMLValidator.validate("<r>" + out2 + "</r>")).toBe(true);
  expect(stripComments(out2)).not.toContain("<script>");
});

});

