// deno-lint-ignore-file no-external-import
import { expect, type testing } from "@libs/testing"
import { fromFileUrl } from "@std/path"
import { createWriteStream, promises } from "node:fs"
const imported = new URL(import.meta.url).hash.slice(1) || "parse"
const { parse } = await import(`./${imported === "wasm" ? "wasm/parse" : "parse"}.ts`) as typeof import("./parse.ts")

//Huge xml file generator
export async function write(size: number) {
  const path = fromFileUrl(import.meta.resolve(`./bench/assets/x-${size}x-large.xml`))
  if (await promises.access(path).catch(() => false))
    return
  const file = createWriteStream(path, { flags: "w" })
  const encoder = new TextEncoder()
  await new Promise((solve) => file.write(encoder.encode("<root>"), solve))
  for (let i = 0; i < (2 ** size) * 15500; i++)
    await new Promise((solve) => file.write(encoder.encode(`<child>${Math.random()}</child>`), solve))
  await new Promise((solve) => file.write(encoder.encode("</root>"), solve))
  await new Promise((solve) => file.end(solve))
}

Deno.test("`parse()` xml syntax tag", () =>
  expect(
    parse(`
  <root>hello world</root>
`),
  ).toEqual(
    {
      root: "hello world",
    },
  ))

Deno.test("`parse()` xml syntax tag with attributes", () =>
  expect(
    parse(`
  <root lang="en" type="greeting">hello world</root>
`),
  ).toEqual(
    {
      root: {
        "@lang": "en",
        "@type": "greeting",
        "#text": "hello world",
      },
    },
  ))

Deno.test("`parse()` xml syntax self-closing tag", () =>
  expect(
    parse(`
  <root/>
`),
  ).toEqual(
    {
      root: null,
    },
  ))

Deno.test("`parse()` xml syntax self-closing with attributes", () =>
  expect(
    parse(`
  <root lang="en" type="greeting" text="hello world"></root>
`),
  ).toEqual(
    {
      root: {
        "@lang": "en",
        "@type": "greeting",
        "@text": "hello world",
      },
    },
  ))

Deno.test("`parse()` xml syntax empty tag", () =>
  expect(
    parse(`
  <root></root>
`),
  ).toEqual(
    {
      root: null,
    },
  ))

Deno.test("`parse()` xml syntax empty tag with attributes", () =>
  expect(
    parse(`
  <root type="test"></root>
`),
  ).toEqual(
    {
      root: {
        "@type": "test",
      },
    },
  ))

Deno.test("`parse()` xml syntax simple tree", () =>
  expect(
    parse(`
  <root>
    <child>
      <subchild>.....</subchild>
    </child>
  </root>
`),
  ).toEqual(
    {
      root: {
        child: {
          subchild: ".....",
        },
      },
    },
  ))

Deno.test("`parse()` xml syntax simple tree with same tags", () =>
  expect(
    parse(`
  <root>
    <child>world</child>
    <child>monde</child>
    <child>世界</child>
    <child>🌏</child>
  </root>
`),
  ).toEqual(
    {
      root: {
        child: ["world", "monde", "世界", "🌏"],
      },
    },
  ))

Deno.test("`parse()` xml syntax simple tree with same tags and attributes", () =>
  expect(
    parse(`
  <root>
    <child lang="en">world</child>
    <child lang="fr">monde</child>
    <child lang="zh">世界</child>
    <child lang="🦕">🌏</child>
  </root>
`),
  ).toEqual(
    {
      root: {
        child: [
          { "@lang": "en", "#text": "world" },
          { "@lang": "fr", "#text": "monde" },
          { "@lang": "zh", "#text": "世界" },
          { "@lang": "🦕", "#text": "🌏" },
        ],
      },
    },
  ))

Deno.test("`parse()` xml syntax simple tree with nested tags of same name", () =>
  expect(
    parse(`
  <root>
    <child>
      <child>
        <child>
          <child/>
        </child>
      </child>
    </child>
  </root>
`),
  ).toEqual(
    {
      root: {
        child: { child: { child: { child: null } } },
      },
    },
  ))

Deno.test("`parse()` xml syntax mixed content", () =>
  expect(
    parse(`
  <root>some <b>bold</b> text</root>
`),
  ).toEqual(
    {
      root: {
        "#text": "some bold text",
        b: "bold",
      },
    },
  ))

Deno.test("`parse()` xml syntax nested mixed content", () =>
  expect(
    parse(`
  <root>some <b>bold <i>italic</i> </b> text</root>
`),
  ).toEqual(
    {
      root: {
        "#text": "some bold italic text",
        b: {
          "#text": "bold italic",
          i: "italic",
        },
      },
    },
  ))

Deno.test("`parse()` xml syntax xml prolog", () =>
  expect(
    parse(
      `
  <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
  <root></root>
`,
    ),
  ).toEqual(
    {
      "@version": "1.0",
      "@encoding": "UTF-8",
      "@standalone": "yes",
      root: null,
    },
  ))

Deno.test("`parse()` xml syntax xml stylesheet", () =>
  expect(
    parse(
      `
  <?xml version="1.0" encoding="UTF-8"?>
  <?xml-stylesheet href="styles1.xsl" type="text/xsl"?>
  <?xml-stylesheet href="styles2.xsl" type="text/xsl"?>
  <?xml-stylesheet href="styles3.xsl" type="text/xsl"?>
  <root></root>
`,
    ),
  ).toEqual(
    {
      "@version": "1.0",
      "@encoding": "UTF-8",
      "#instructions": {
        "xml-stylesheet": [{
          "@href": "styles1.xsl",
          "@type": "text/xsl",
        }, {
          "@href": "styles2.xsl",
          "@type": "text/xsl",
        }, {
          "@href": "styles3.xsl",
          "@type": "text/xsl",
        }],
      },
      root: null,
    },
  ))

Deno.test("`parse()` xml syntax xml stylesheet (sitemap.xml example)", () => {
  expect(
    parse(`
      <?xml version="1.0" encoding="utf-8" standalone="yes" ?>
      <?xml-stylesheet type="text/xsl" href="sitemap-style.xml" ?>
      <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
         <url>
          <loc>https://example.com</loc>
          <lastmod>2025-05-30T03:50:28-04:00</lastmod>
        </url>
      </urlset>`),
  ).toEqual(
    {
      "#instructions": {
        "xml-stylesheet": {
          "@href": "sitemap-style.xml",
          "@type": "text/xsl",
        },
      },
      "@encoding": "utf-8",
      "@standalone": "yes",
      "@version": "1.0",
      urlset: {
        "@xmlns": "http://www.sitemaps.org/schemas/sitemap/0.9",
        "@xmlns:xhtml": "http://www.w3.org/1999/xhtml",
        url: {
          lastmod: "2025-05-30T03:50:28-04:00",
          loc: "https://example.com",
        },
      },
    },
  )
})

Deno.test("`parse()` xml syntax doctype", () =>
  expect(
    parse(
      `
  <!DOCTYPE type "quoted attribute">
  <root></root>
`,
    ),
  ).toEqual(
    {
      "#doctype": {
        "@type": "",
        "@quoted attribute": "",
      },
      root: null,
    },
  ))

Deno.test("`parse()` xml syntax doctype with element", () =>
  expect(
    parse(
      `
  <!DOCTYPE type "quoted attribute"
    [
      <!ELEMENT note (to,from,heading,body)>
      <!ELEMENT to (#PCDATA)>
      <!ELEMENT from (#PCDATA)>
      <!ELEMENT heading (#PCDATA)>
      <!ELEMENT body (#PCDATA)>
    ]
  >
  <root></root>
`,
    ),
  ).toEqual(
    {
      "#doctype": {
        "@type": "",
        "@quoted attribute": "",
        note: "to,from,heading,body",
        to: "#PCDATA",
        from: "#PCDATA",
        heading: "#PCDATA",
        body: "#PCDATA",
      },
      root: null,
    },
  ))

Deno.test("`parse()` xml syntax case sensitive", () =>
  expect(
    parse(`
  <root>
    <child>
      <subchild>1</subchild>
      <subchild>2</subchild>
    </child>
    <Child>
      <subchild></subchild>
      <SubChild></SubChild>
    </Child>
    <CHILD></CHILD>
  </root>
`),
  ).toEqual(
    {
      root: {
        child: {
          subchild: ["1", "2"],
        },
        Child: {
          subchild: null,
          SubChild: null,
        },
        CHILD: null,
      },
    },
  ))

Deno.test("`parse()` xml syntax defined entities", () =>
  expect(
    parse(`
  <root>
    &lt; &gt; &amp; &apos; &quot;
  </root>
`),
  ).toEqual(
    {
      root: `< > & ' "`,
    },
  ))

Deno.test("`parse()` decodes references once in attributes and text", async () => {
  const input = `<r a="&amp;lt;">&amp;amp; &amp;#65; &#38;lt; &#x1F600;</r>`
  const expected = { r: { "@a": "&lt;", "#text": "&amp; &#65; &lt; 😀" } }
  expect(parse(input)).toEqual(expected)
  expect(await parse(new Response(input).body!)).toEqual(expected)
})

Deno.test("`parse()` preserves literal references in CDATA", () => {
  expect(parse(`<r><![CDATA[&lt; &#65;]]></r>`)).toEqual({ r: "&lt; &#65;" })
  expect(parse(`<r>t &amp; <![CDATA[&amp;]]></r>`)).toEqual({ r: "t & &amp;" })
})

Deno.test("`parse()` xml syntax decimal entity reference", () =>
  expect(
    parse(`
  <root>
    &#38;
  </root>
`),
  ).toEqual(
    {
      root: "&",
    },
  ))

Deno.test("`parse()` xml syntax hexadecimal entity reference", () =>
  expect(
    parse(`
  <root>
    &#x26; &#xA9; &#xa9;
  </root>
`),
  ).toEqual(
    {
      root: "& © ©",
    },
  ))

Deno.test("`parse()` xml syntax comments", () =>
  expect(
    parse(`
  <root>
    <!-- COMMENT 1 -->
    <child type="test" />
    <!-- COMMENT 2 -->
    <!--+++++++++++++++++++++-->
  </root>
`),
  ).toEqual(
    {
      root: {
        "#comments": ["COMMENT 1", "COMMENT 2", "+++++++++++++++++++++"],
        child: {
          "@type": "test",
        },
      },
    },
  ))

Deno.test("`parse()` xml syntax comments in-between text nodes", () =>
  expect(
    parse(`
    <root>
      Hello
      <!-- COMMENT -->
      world
    </root>
  `),
  ).toEqual(
    {
      root: {
        "#comments": ["COMMENT"],
        "#text": "Hello world",
      },
    },
  ))

Deno.test("`parse()` xml syntax white spaces preserved", () =>
  expect(
    parse(`
  <root>
    Hello     world   how
are   you?
  </root>
`),
  ).toEqual(
    {
      root: `Hello     world   how
are   you?`,
    },
  ))

Deno.test("`parse()` xml syntax CDATA", () =>
  expect(
    parse(`
  <root>
    <script type="text/javascript"><![CDATA[function match(a,b) {
      if (a < b && a < 0) { return 1; }
      else { return 0; }
  }]]></script>
  </root>
`),
  ).toEqual(
    {
      root: {
        script: {
          "@type": "text/javascript",
          "#text": `function match(a,b) {
      if (a < b && a < 0) { return 1; }
      else { return 0; }
  }`,
        },
      },
    },
  ))

Deno.test("`parse()` xml syntax mixed content with CDATA", () =>
  expect(
    parse(`
  <root>
    <script type="text/javascript">this is a <b>test</b> <![CDATA[function match(a,b) {
      if (a < b && a < 0) { return 1; }
      else { return 0; }
  }]]></script>
  </root>
`),
  ).toEqual(
    {
      root: {
        script: {
          "@type": "text/javascript",
          "#text": `this is a test function match(a,b) {
      if (a < b && a < 0) { return 1; }
      else { return 0; }
  }`,
          b: "test",
        },
      },
    },
  ))

Deno.test("`parse()` xml syntax with multiple CDATA's", () =>
  expect(
    parse(`
    <root>
      <text><![CDATA[ a ]]></text>
      <text><![CDATA[ b ]]></text>
    </root>`),
  ).toEqual(
    {
      root: {
        text: [
          "a",
          "b",
        ],
      },
    },
  ))

Deno.test("`parse()` xml space preserve", () =>
  expect(
    parse(`
    <root>
      <text xml:space="preserve"> hello<b> the</b>  world </text>
    </root>`),
  ).toEqual(
    {
      root: {
        text: {
          "#text": " hello the  world ",
          "@xml:space": "preserve",
          b: "the",
        },
      },
    },
  ))

//Errors checks

Deno.test("`parse()` xml syntax unique root", () =>
  expect(() =>
    parse(`
  <root>
    <child>
      <subchild>.....</subchild>
    </child>
  </root>
  <root>
    <child>
      <subchild>.....</subchild>
    </child>
  </root>
`)
  ).toThrow(SyntaxError))

Deno.test("`parse()` xml syntax closing tag", () =>
  expect(() =>
    parse(`
  <root>
    <child>
  </root>
`)
  ).toThrow(SyntaxError))

Deno.test("`parse()` xml syntax closing properly nested", () =>
  expect(() =>
    parse(`
  <root>
    <child><subchild></child></subchild>
  </root>
`)
  ).toThrow(SyntaxError))

Deno.test("`parse()` xml syntax attributes quoted", () =>
  expect(() =>
    parse(`
  <root>
    <child test=hey></child>
  </root>
`)
  ).toThrow(SyntaxError))

Deno.test("`parse()` xml syntax attributes properly quoted", () =>
  expect(() =>
    parse(`
  <root>
    <child test="hey></child>
  </root>
`)
  ).toThrow(SyntaxError))

Deno.test("`parse()` xml syntax first character", () => {
  expect(() => parse(`a>1</a>`)).toThrow(SyntaxError)
  expect(() => parse(`xml`)).toThrow(SyntaxError)
  expect(() => parse(`""`)).toThrow(SyntaxError)
  expect(() => parse(`{a: 1}`)).toThrow(SyntaxError)
})

//Example below were taken from https://www.w3schools.com/xml/default.asp

Deno.test("`parse()` xml example w3schools.com#1", () =>
  expect(
    parse(`
  <note>
    <to>Tove</to>
    <from>Jani</from>
    <heading>Reminder</heading>
    <body>Don't forget me this weekend!</body>
  </note>
`),
  ).toEqual(
    {
      note: {
        to: "Tove",
        from: "Jani",
        heading: "Reminder",
        body: "Don't forget me this weekend!",
      },
    },
  ))

Deno.test("`parse()` xml example w3schools.com#2", () =>
  expect(
    parse(`
  <note>
    <date>2015-09-01</date>
    <hour>08:30</hour>
    <to>Tove</to>
    <from>Jani</from>
    <body>Don't forget me this weekend!</body>
  </note>
`),
  ).toEqual(
    {
      note: {
        date: "2015-09-01",
        hour: "08:30",
        to: "Tove",
        from: "Jani",
        body: "Don't forget me this weekend!",
      },
    },
  ))

Deno.test("`parse()` xml example w3schools.com#3", () =>
  expect(
    parse(`
  <bookstore>

    <book category="cooking">
      <title lang="en">Everyday Italian</title>
      <author>Giada De Laurentiis</author>
      <year>2005</year>
      <price>30.00</price>
    </book>

    <book category="children">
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

  </bookstore>
`),
  ).toEqual(
    {
      bookstore: {
        book: [
          {
            "@category": "cooking",
            title: { "@lang": "en", "#text": "Everyday Italian" },
            author: "Giada De Laurentiis",
            year: "2005",
            price: "30.00",
          },
          {
            "@category": "children",
            title: { "@lang": "en", "#text": "Harry Potter" },
            author: "J K. Rowling",
            year: "2005",
            price: "29.99",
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
            year: "2003",
            price: "49.99",
          },
          {
            "@category": "web",
            "@cover": "paperback",
            title: { "@lang": "en", "#text": "Learning XML" },
            author: "Erik T. Ray",
            year: "2003",
            price: "39.95",
          },
        ],
      },
    },
  ))

Deno.test("`parse()` xml example w3schools.com#4", () =>
  expect(
    parse(`
  <nitf>
    <head>
      <title>Colombia Earthquake</title>
    </head>
    <body>
      <headline>
        <hl1>143 Dead in Colombia Earthquake</hl1>
      </headline>
      <byline>
        <bytag>By Jared Kotler, Associated Press Writer</bytag>
      </byline>
      <dateline>
        <location>Bogota, Colombia</location>
        <date>Monday January 25 1999 7:28 ET</date>
      </dateline>
    </body>
  </nitf>
`),
  ).toEqual(
    {
      nitf: {
        head: {
          title: "Colombia Earthquake",
        },
        body: {
          headline: {
            hl1: "143 Dead in Colombia Earthquake",
          },
          byline: {
            bytag: "By Jared Kotler, Associated Press Writer",
          },
          dateline: {
            location: "Bogota, Colombia",
            date: "Monday January 25 1999 7:28 ET",
          },
        },
      },
    },
  ))

Deno.test("`parse()` xml example w3schools.com#5", () =>
  expect(
    parse(
      `
  <current_observation>

    <credit>NOAA's National Weather Service</credit>
    <credit_URL>http://weather.gov/</credit_URL>

    <image>
      <url>http://weather.gov/images/xml_logo.gif</url>
      <title>NOAA's National Weather Service</title>
      <link>http://weather.gov</link>
    </image>

    <location>New York/John F. Kennedy Intl Airport, NY</location>
    <station_id>KJFK</station_id>
    <latitude>40.66</latitude>
    <longitude>-73.78</longitude>
    <observation_time_rfc822>Mon, 11 Feb 2008 06:51:00 -0500 EST
    </observation_time_rfc822>

    <weather>A Few Clouds</weather>
    <temp_f>11</temp_f>
    <temp_c>-12</temp_c>
    <relative_humidity>36</relative_humidity>
    <wind_dir>West</wind_dir>
    <wind_degrees>280</wind_degrees>
    <wind_mph>18.4</wind_mph>
    <wind_gust_mph>29</wind_gust_mph>
    <pressure_mb>1023.6</pressure_mb>
    <pressure_in>30.23</pressure_in>
    <dewpoint_f>-11</dewpoint_f>
    <dewpoint_c>-24</dewpoint_c>
    <windchill_f>-7</windchill_f>
    <windchill_c>-22</windchill_c>
    <visibility_mi>10.00</visibility_mi>

    <icon_url_base>http://weather.gov/weather/images/fcicons/</icon_url_base>
    <icon_url_name>nfew.jpg</icon_url_name>
    <disclaimer_url>http://weather.gov/disclaimer.html</disclaimer_url>
    <copyright_url>http://weather.gov/disclaimer.html</copyright_url>

  </current_observation>
`,
      { revive: { numbers: true } },
    ),
  ).toEqual(
    {
      current_observation: {
        credit: "NOAA's National Weather Service",
        credit_URL: "http://weather.gov/",
        image: {
          url: "http://weather.gov/images/xml_logo.gif",
          title: "NOAA's National Weather Service",
          link: "http://weather.gov",
        },
        location: "New York/John F. Kennedy Intl Airport, NY",
        station_id: "KJFK",
        latitude: 40.66,
        longitude: -73.78,
        observation_time_rfc822: "Mon, 11 Feb 2008 06:51:00 -0500 EST",
        weather: "A Few Clouds",
        temp_f: 11,
        temp_c: -12,
        relative_humidity: 36,
        wind_dir: "West",
        wind_degrees: 280,
        wind_mph: 18.4,
        wind_gust_mph: 29,
        pressure_mb: 1023.6,
        pressure_in: 30.23,
        dewpoint_f: -11,
        dewpoint_c: -24,
        windchill_f: -7,
        windchill_c: -22,
        visibility_mi: 10.00,
        icon_url_base: "http://weather.gov/weather/images/fcicons/",
        icon_url_name: "nfew.jpg",
        disclaimer_url: "http://weather.gov/disclaimer.html",
        copyright_url: "http://weather.gov/disclaimer.html",
      },
    },
  ))

Deno.test("`parse()` xml example w3schools.com#6", () =>
  expect(
    parse(`
  <breakfast_menu>
    <food>
        <name>Belgian Waffles</name>
        <price>$5.95</price>
        <description>
        Two of our famous Belgian Waffles with plenty of real maple syrup
        </description>
        <calories>650</calories>
    </food>
    <food>
        <name>Strawberry Belgian Waffles</name>
        <price>$7.95</price>
        <description>
        Light Belgian waffles covered with strawberries and whipped cream
        </description>
        <calories>900</calories>
    </food>
    <food>
        <name>Berry-Berry Belgian Waffles</name>
        <price>$8.95</price>
        <description>
        Belgian waffles covered with assorted fresh berries and whipped cream
        </description>
        <calories>900</calories>
    </food>
    <food>
        <name>French Toast</name>
        <price>$4.50</price>
        <description>
        Thick slices made from our homemade sourdough bread
        </description>
        <calories>600</calories>
    </food>
    <food>
        <name>Homestyle Breakfast</name>
        <price>$6.95</price>
        <description>
        Two eggs, bacon or sausage, toast, and our ever-popular hash browns
        </description>
        <calories>950</calories>
    </food>
  </breakfast_menu>
`),
  ).toEqual(
    {
      breakfast_menu: {
        food: [
          {
            name: "Belgian Waffles",
            price: "$5.95",
            description: "Two of our famous Belgian Waffles with plenty of real maple syrup",
            calories: "650",
          },
          {
            name: "Strawberry Belgian Waffles",
            price: "$7.95",
            description: "Light Belgian waffles covered with strawberries and whipped cream",
            calories: "900",
          },
          {
            name: "Berry-Berry Belgian Waffles",
            price: "$8.95",
            description: "Belgian waffles covered with assorted fresh berries and whipped cream",
            calories: "900",
          },
          {
            name: "French Toast",
            price: "$4.50",
            description: "Thick slices made from our homemade sourdough bread",
            calories: "600",
          },
          {
            name: "Homestyle Breakfast",
            price: "$6.95",
            description: "Two eggs, bacon or sausage, toast, and our ever-popular hash browns",
            calories: "950",
          },
        ],
      },
    },
  ))

// Parser options

Deno.test("`parse()` xml parser option no flatten text", () =>
  expect(
    parse(
      `
<root>
  <child>
    <grand-child>family</grand-child>
  </child>
</root>
`,
      { flatten: { text: false } },
    ),
  ).toEqual(
    {
      root: {
        child: {
          "grand-child": {
            "#text": "family",
          },
        },
      },
    },
  ))

Deno.test("`parse()` xml parser option revive", () =>
  expect(
    parse(
      `
  <?xml version="1.0"?>
  <root>
    <empty></empty>
    <number>1</number>
    <number_negative>-1</number_negative>
    <number_hex>0xAC</number_hex>
    <number_octal>0o667</number_octal>
    <boolean>true</boolean>
  </root>
`,
      { revive: { booleans: true, numbers: true } },
    ),
  ).toEqual(
    {
      "@version": "1.0",
      root: {
        empty: null,
        number: 1,
        number_negative: -1,
        number_hex: 0xac,
        number_octal: 0o667,
        boolean: true,
      },
    },
  ))

Deno.test("`parse()` xml parser option no-revive", () =>
  expect(
    parse(
      `
  <?xml version="1.0"?>
  <root>
    <empty></empty>
    <number>1</number>
    <number_negative>-1</number_negative>
    <number_hex>0xac</number_hex>
    <number_octal>0o667</number_octal>
    <boolean>true</boolean>
  </root>
`,
      { flatten: { empty: false }, revive: { booleans: false, numbers: false } },
    ),
  ).toEqual(
    {
      "@version": "1.0",
      root: {
        empty: "",
        number: "1",
        number_negative: "-1",
        number_hex: "0xac",
        number_octal: "0o667",
        boolean: "true",
      },
    },
  ))

Deno.test("`parse()` xml parser reviver", () =>
  expect(
    parse(
      `
  <root>
    <not>true</not>
    <attribute delete="true"/>
    <delete/>
  </root>
`,
      {
        revive: {
          custom({ name, key, value }) {
            if (name === "not")
              return !value
            if (name === "delete")
              return undefined
            if ((name === "attribute") && (key === "@delete"))
              return undefined
            return value
          },
        },
      },
    ),
  ).toEqual(
    {
      root: {
        not: false,
        attribute: null,
      },
    },
  ))

Deno.test("`parse()` xml parser option clean", () =>
  expect(
    parse(
      `
  <?xml version="1.0" encoding="UTF-8"?>
  <?xml-stylesheet href="styles.xsl" type="text/xsl"?>
  <!DOCTYPE type "quoted attribute">
  <root>
    <a attr="test">foo</a>
  </root>
  `,
      { clean: { attributes: true, comments: true, doctype: true, instructions: true } },
    ),
  ).toEqual(
    {
      root: {
        a: "foo",
      },
    },
  ))

Deno.test("`parse()` xml parser option clean (no matching elements)", () =>
  expect(
    parse(
      `
    <?xml version="1.0" encoding="UTF-8"?>
    <root>
      <a attr="test">foo</a>
    </root>
    `,
      { clean: { attributes: true, comments: true, doctype: true, instructions: true } },
    ),
  ).toEqual(
    {
      root: {
        a: "foo",
      },
    },
  ))

Deno.test("`parse()` xml parser option no clean", () =>
  expect(
    parse(
      `
    <?xml version="1.0" encoding="UTF-8"?>
    <?xml-stylesheet href="styles.xsl" type="text/xsl"?>
    <!DOCTYPE type "quoted attribute">
    <root>
      <a attr="test">foo</a>
    </root>
    `,
      { clean: { attributes: false, comments: false, doctype: false, instructions: false } },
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
      },
      root: {
        a: {
          "@attr": "test",
          "#text": "foo",
        },
      },
    },
  ))

Deno.test("`parse()` xml parser option flatten", () =>
  expect(
    parse(
      `
    <root>
      <attributes foo="1" bar="2"></attributes>
      <text>foo</text>
      <empty></empty>
    </root>
    `,
      { flatten: { attributes: true, text: true, empty: true } },
    ),
  ).toEqual(
    {
      root: {
        attributes: { foo: "1", bar: "2" },
        text: "foo",
        empty: null,
      },
    },
  ))

Deno.test("`parse()` xml parser option no flatten", () =>
  expect(
    parse(
      `
      <root>
        <attributes foo="1" bar="2"></attributes>
        <text>foo</text>
        <empty></empty>
      </root>
      `,
      { flatten: { attributes: false, text: false, empty: false } },
    ),
  ).toEqual(
    {
      root: {
        attributes: { "@foo": "1", "@bar": "2" },
        text: { "#text": "foo" },
        empty: { "#text": "" },
      },
    },
  ))

Deno.test("`parse()` xml parser option revive", () =>
  expect(
    parse(
      `
      <root>
        <trim> hello </trim>
        <preserve xml:space="preserve"> world </preserve>
        <entities>&lt; &gt; &amp; &apos; &quot;</entities>
        <boolean>true</boolean>
        <boolean>false</boolean>
        <integer>1</integer>
        <float>3.14</float>
      </root>
      `,
      { revive: { trim: true, entities: true, booleans: true, numbers: true } },
    ),
  ).toEqual(
    {
      root: {
        trim: "hello",
        preserve: { "@xml:space": "preserve", "#text": " world " },
        entities: `< > & ' "`,
        boolean: [true, false],
        integer: 1,
        float: 3.14,
      },
    },
  ))

Deno.test("`parse()` xml parser option mode 'xml'", () =>
  expect(() =>
    parse(
      `
    <root foo=bar></root>
  `,
      { mode: "xml" },
    )
  ).toThrow(SyntaxError)) // Tracking issue: https://github.com/denoland/std/issues/7212
;(imported === "wasm" ? Deno.test : Deno.test.ignore)("`parse()` xml parser option mode 'html'", () =>
  expect(
    parse(
      `
      <root foo=bar></root>
    `,
      // deno-lint-ignore no-explicit-any
      { mode: "html" as any },
    ),
  ).toEqual({
    root: {
      "@foo": "bar",
    },
  }))

// Metadata

Deno.test("`parse()` xml parser option metadata", () => {
  const xml = parse(
    `
  <root>
    <child>
      <grand-child></grand-child>
    </child>
    <sibling>A</sibling>
    <sibling>B</sibling>
    <sibling>C</sibling>
    <sibling>D</sibling>
  </root>
  `,
    { flatten: { text: false, empty: false } },
  ) as testing

  expect(xml.root?.child?.["grand-child"]?.["~parent"]).toEqual(xml.root.child)
  expect(xml.root?.child?.["grand-child"]?.["~name"]).toBe("grand-child")
  expect(xml.root?.child?.["~parent"]).toEqual(xml.root)
  expect(xml.root?.child?.["~name"]).toBe("child")
  expect(xml.root?.["~parent"]).toBe(xml)
  expect(xml.root?.["~name"]).toBe("root")
  expect(xml["~parent"]).toBeNull()
  expect(xml.root?.sibling?.["~parent"]).toEqual(xml.root)
  expect(xml.root?.sibling?.["~name"]).toBe("sibling")
})

// Other inputs

Deno.test("`parse()` using a stream", { permissions: { read: true } }, async () => {
  const file = await Deno.open(fromFileUrl(import.meta.resolve("./bench/assets/small.xml")))
  expect(await parse(file.readable)).toEqual(
    {
      "#comments": [
        "From https://www.w3schools.com/xml/note.xml",
      ],
      note: {
        body: "Don't forget me this weekend!",
        from: "Jani",
        heading: "Reminder",
        to: "Tove",
      },
    },
  )
})

Deno.test("`parse()` using a stream with declaration, doctype, instructions and cdata", async () =>
  expect(
    await parse(
      new Response(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<?xml-stylesheet href="style.xsl" type="text/xsl"?>
<!DOCTYPE root SYSTEM "root.dtd">
<root lang="en"><![CDATA[<hello>]]></root>`).body!,
    ),
  ).toEqual(
    {
      "@version": "1.0",
      "@encoding": "UTF-8",
      "@standalone": "yes",
      "#instructions": {
        "xml-stylesheet": { "@href": "style.xsl", "@type": "text/xsl" },
      },
      // The wasm backend buffers streams and parses them as strings, so unlike @std streaming events it also exposes the doctype keywords
      "#doctype": imported === "wasm" ? { "@root": "", "@SYSTEM": "", "@root.dtd": "" } : { "@root": "", "@root.dtd": "" },
      root: { "@lang": "en", "#text": "<hello>" },
    },
  ))

Deno.test("`parse()` using a stream with text nodes split across chunks", async () => {
  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode("<root>hello "))
      controller.enqueue(encoder.encode("world</root>"))
      controller.close()
    },
  })
  expect(await parse(stream)).toEqual({ root: "hello world" })
})

Deno.test("`parse()` xml syntax comments around root node", () =>
  expect(
    parse(`<!-- prolog --><root></root><!-- epilog -->`, { clean: { comments: true } }),
  ).toEqual(
    {
      root: null,
    },
  ))

Deno.test("`parse()` xml syntax instructions after root node", () =>
  expect(
    parse(`<root></root><?pi value="after"?>`),
  ).toEqual(
    {
      "#instructions": {
        pi: { "@value": "after" },
      },
      root: null,
    },
  ))

Deno.test("`parse()` xml syntax unterminated prolog and epilog constructs", { ignore: imported === "wasm" } as testing, () => {
  expect(() => parse(`<!-- unterminated`)).toThrow(SyntaxError)
  expect(() => parse(`<?pi unterminated`)).toThrow(SyntaxError)
  expect(() => parse(`<!DOCTYPE root "unterminated`)).toThrow(SyntaxError)
  expect(() => parse(`<!DOCTYPE root [<!ELEMENT root (#PCDATA)>`)).toThrow(SyntaxError)
  expect(() => parse(`<root/>-->`)).toThrow(SyntaxError)
  expect(() => parse(`<root/>?>`)).toThrow(SyntaxError)
})

// Size tests

for (let i = 0; i <= 5; i++) {
  const ignore = (i > 1) && (!Deno.env.get("CI"))
  Deno.test(`\`parse()\` parse large files ~${(2 ** i)}Mb`, { permissions: { read: true, sys: ["uid"], write: [fromFileUrl(import.meta.resolve("./bench"))] }, ignore } as testing, async () => {
    await write(i)
    const file = await Deno.open(fromFileUrl(import.meta.resolve(`${fromFileUrl(import.meta.resolve("./bench"))}/assets/x-${i}x-large.xml`)))
    expect(await parse(file.readable)).not.toThrow()
  })
}
