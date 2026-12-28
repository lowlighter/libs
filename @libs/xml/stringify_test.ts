import { parse, type ParseOptions } from "./parse.ts"
import { cdata, comment, stringify, type StringifyOptions } from "./stringify.ts"
import { expect } from "@libs/testing"

// This operation ensure that reforming a parsed XML will still yield same data
const check = (xml: string, options?: ParseOptions & StringifyOptions) => {
  expect(stringify(parse(xml, options), options), xml)
  return parse(stringify(parse(xml, options), options), options)
}

Deno.test("`stringify()` xml syntax xml prolog", () =>
  expect(
    check(
      `<?xml version="1.0" encoding="UTF-8"?>
<root/>`,
    ),
  ).toEqual(
    {
      "@version": "1.0",
      "@encoding": "UTF-8",
      root: null,
    },
  ))

Deno.test("`stringify()` xml syntax xml stylesheet", () =>
  expect(
    check(
      `<?xml version="1.0" encoding="UTF-8"?>
  <?xml-stylesheet href="styles.xsl" type="text/xsl"?>
  <root/>`,
    ),
  ).toEqual(
    {
      "@version": "1.0",
      "@encoding": "UTF-8",
      "#instructions": {
        "xml-stylesheet": {
          "@href": "styles.xsl",
          "@type": "text/xsl",
        },
      },
      root: null,
    },
  ))

Deno.test("`stringify()` xml syntax doctype", () =>
  expect(
    check(
      `<!DOCTYPE type "quoted attribute" [
          <!ELEMENT element (value)>
        ]>
  <root/>`,
    ),
  ).toEqual(
    {
      "#doctype": {
        "@type": "",
        "@quoted attribute": "",
        element: "value",
      },
      root: null,
    },
  ))

Deno.test("`stringify()` lume example issue #96", () => {
  expect(stringify({
    "@version": "1.0",
    "@encoding": "UTF-8",
    urlset: {
      "@xmlns": "http://www.sitemaps.org/schemas/sitemap/0.9",
      "@xmlns:xhtml": "http://www.w3.org/1999/xhtml",
      url: [
        {
          loc: "https://example.com/overrided-page2/",
          lastmod: "2020-06-21T00:00:00.000Z",
        },
        {
          loc: "https://example.com/page5/",
          lastmod: "1979-06-21T23:45:00.000Z",
        },
        {
          loc: "https://example.com/page_3/",
          lastmod: "2020-01-01T00:00:00.000Z",
        },
        {
          loc: "https://example.com/pages/new-name/page7/",
          lastmod: "2022-01-02T00:00:00.000Z",
        },
        {
          loc: "https://example.com/pages/page4/",
          lastmod: "2021-01-02T18:32:00.000Z",
        },
        {
          loc: "https://example.com/pages/page6/",
          lastmod: "2022-01-01T00:00:00.000Z",
        },
      ],
    },
    "#instructions": {
      "xml-stylesheet": { "@href": "/sitemap-style.xml", "@type": "text/xsl" },
    },
  })).toEqual(
    `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet href="/sitemap-style.xml" type="text/xsl"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>https://example.com/overrided-page2/</loc>
    <lastmod>2020-06-21T00:00:00.000Z</lastmod>
  </url>
  <url>
    <loc>https://example.com/page5/</loc>
    <lastmod>1979-06-21T23:45:00.000Z</lastmod>
  </url>
  <url>
    <loc>https://example.com/page_3/</loc>
    <lastmod>2020-01-01T00:00:00.000Z</lastmod>
  </url>
  <url>
    <loc>https://example.com/pages/new-name/page7/</loc>
    <lastmod>2022-01-02T00:00:00.000Z</lastmod>
  </url>
  <url>
    <loc>https://example.com/pages/page4/</loc>
    <lastmod>2021-01-02T18:32:00.000Z</lastmod>
  </url>
  <url>
    <loc>https://example.com/pages/page6/</loc>
    <lastmod>2022-01-01T00:00:00.000Z</lastmod>
  </url>
</urlset>`,
  )
})

for (const indent of ["  ", ""]) {
  Deno.test(`\`stringify()\` xml example w3schools.com#3 (indent = "${indent}")`, () =>
    expect(
      check(
        `
      <?xml version="1.0" encoding="UTF-8"?>
      <?xml-stylesheet href="styles.xsl" type="text/xsl"?>
      <!DOCTYPE type "quoted attribute" [
        <!ELEMENT element (value)>
      ]>
      <bookstore>
        <notebook/>
        <book category="cooking">
          <!-- Comment Node -->
          <title lang="en">Everyday Italian</title>
          <author>Giada De Laurentiis</author>
          <year>2005</year>
          <price>30</price>
        </book>
        <book category="children">
          <!-- First Comment Node -->
          <!-- Second Comment Node -->
          <title lang="en">Harry Potter</title>
          <author>J K. Rowling</author>
          <year>2005</year>
          <price>29.99</price>
        </book>
        <book category="web">
          <title lang="en">XQuery Kick Start</title>
          <author>James McGovern</author>
          <author>Per Bothner</author>
          <author>Kurt Cagle</author>
          <author>James Linn</author>
          <author>Vaidyanathan Nagarajan</author>
          <year>2003</year>
          <price>49.99</price>
        </book>
        <book category="web" cover="paperback">
          <title lang="en">Learning XML</title>
          <author>Erik T. Ray</author>
          <year>2003</year>
          <price>39.95</price>
        </book>
      </bookstore>`,
        { revive: { booleans: true, numbers: true }, format: { indent } },
      ),
    ).toEqual(
      {
        "@version": "1.0",
        "@encoding": "UTF-8",
        "#instructions": {
          "xml-stylesheet": {
            "@href": "styles.xsl",
            "@type": "text/xsl",
          },
        },
        "#doctype": {
          "@type": "",
          "@quoted attribute": "",
          element: "value",
        },
        bookstore: {
          notebook: null,
          book: [
            {
              "@category": "cooking",
              title: { "@lang": "en", "#text": "Everyday Italian" },
              author: "Giada De Laurentiis",
              year: 2005,
              price: 30,
            },
            {
              "@category": "children",
              title: { "@lang": "en", "#text": "Harry Potter" },
              author: "J K. Rowling",
              year: 2005,
              price: 29.99,
            },
            {
              "@category": "web",
              title: { "@lang": "en", "#text": "XQuery Kick Start" },
              author: [
                "James McGovern",
                "Per Bothner",
                "Kurt Cagle",
                "James Linn",
                "Vaidyanathan Nagarajan",
              ],
              year: 2003,
              price: 49.99,
            },
            {
              "@category": "web",
              "@cover": "paperback",
              title: { "@lang": "en", "#text": "Learning XML" },
              author: "Erik T. Ray",
              year: 2003,
              price: 39.95,
            },
          ],
        },
      },
    ))
}

Deno.test("`stringify()` xml types", () =>
  expect(
    check(
      `<types>
    <boolean>true</boolean>
    <null/>
    <string>hello</string>
  </types>`,
      { revive: { booleans: true } },
    ),
  ).toEqual(
    {
      types: {
        boolean: true,
        null: null,
        string: "hello",
      },
    },
  ))

Deno.test("`stringify()` round-trips references and less-than signs in attributes", () => {
  const document = { r: { "@a": "x<y", "#text": "&amp;" } }
  expect(parse(stringify(document))).toEqual(document)
})

Deno.test("`stringify()` xml entities", () =>
  expect(
    check(`<string>&quot; &lt; &gt; &amp; &apos;</string>`),
  ).toEqual(
    {
      string: `" < > & '`,
    },
  ))

Deno.test(
  "`stringify()` xml entities are escaped only where needed",
  () =>
    expect(stringify({
      root: {
        "@attribute": `<text with escaped quotes (',") and ampersand &>`,
        text: `only <, > and & should be escaped, not " and '`,
      },
    }, { format: { breakline: 0 } })).toEqual(
      `
<root attribute="&lt;text with escaped quotes (&apos;,&quot;) and ampersand &amp;>">
  <text>
    only &lt;, &gt; and &amp; should be escaped, not " and '
  </text>
</root>`.trim(),
    ),
)

Deno.test(
  "`stringify()` xml entiries are always escaped when escapeAllEntities is true",
  () =>
    expect(stringify({
      root: {
        "@attribute": `< > &, ", '`,
        text: `< > &, ", '`,
      },
    }, { replace: { entities: true }, format: { breakline: 0 } })).toEqual(
      `
<root attribute="&lt; &gt; &amp;, &quot;, &apos;">
  <text>
    &lt; &gt; &amp;, &quot;, &apos;
  </text>
</root>`.trim(),
    ),
)

Deno.test("`stringify()` xml space preserve", () =>
  expect(
    check(`<text xml:space="preserve"> hello world </text>`),
  ).toEqual(
    {
      text: {
        "#text": " hello world ",
        "@xml:space": "preserve",
      },
    },
  ))

Deno.test("`stringify()` cdata is preserved on root nodes", () =>
  expect(
    stringify({ string: cdata(`hello <world>`) }),
  ).toBe("<string><![CDATA[hello <world>]]></string>"))

Deno.test("`stringify()` cdata is preserved on child nodes", () =>
  expect(
    stringify({ nested: { string: cdata(`hello <world>`) } }),
  ).toBe(`
<nested>
  <string><![CDATA[hello <world>]]></string>
</nested>`.trim()))

Deno.test("`stringify()` comments is preserved on root nodes", () =>
  expect(
    stringify({ string: comment(`hello world`) }),
  ).toBe("<string><!--hello world--></string>"))

Deno.test("`stringify()` comments is preserved on child nodes", () =>
  expect(
    stringify({ nested: { string: comment(`hello world`) } }),
  ).toBe(`
<nested>
  <string><!--hello world--></string>
</nested>`.trim()))

Deno.test("`stringify()` does not edit argument", () => {
  const document = Object.freeze({ foo: Object.freeze({ bar: "baz" }) })
  expect(stringify(document, { format: { indent: "" } })).toEqual("<foo><bar>baz</bar></foo>")
})

// Custom replacer

Deno.test("`stringify()` xml replacer", () =>
  expect(
    stringify({ root: { not: true, yes: true, delete: true, attribute: { "@delete": true } } }, {
      replace: {
        custom: ({ name, key, value }) => {
          if ((name === "delete") || (key === "@delete"))
            return undefined
          if ((name === "not") && (key === "#text"))
            return !value
          return value
        },
      },
    }),
  ).toBe(
    `
<root>
  <not>false</not>
  <yes>true</yes>
  <attribute/>
</root>`.trim(),
  ))

//Errors checks

Deno.test("`stringify()` xml syntax no root node", () => expect(() => stringify({})).toThrow(SyntaxError))

Deno.test("`stringify()` xml syntax multiple root nodes", () => expect(() => stringify({ root: null, garbage: null })).toThrow(SyntaxError))
